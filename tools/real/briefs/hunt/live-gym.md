# Order: the gym's training where the live game has it

Read `live-README.md` first. Branch `hunt/live-gym`.

**Now**: at Harbor Fitness the trainer calls exercises and one does them (`src/game/gym/`, `src/game/world/gym.ts`). The look has a scene for it (`src/game/real/games/gym.ts`, `exercises.ts`) and its own room
(`maple/r-gym.ts`), but both were made from an older plan: in the live game the squat rack stands at x -3.85…-2.95, z -5.9…-3.9 (look: -2…-1.1), the dumbbells at x 0.2…2.0, z -3.7 (look: 1.4…3.2, z -6.5), the exercise
balls at (-8.6, -0.6) and (-8.9, 2.45). A guest runs on the treadmill at (-5.5, -4.85) in the live game; the look draws nobody there.

**Wanted**
1. Play the training from beginning to end in the look, as a man and as a woman, on a computer's and a phone's shape: does everybody stand on the mat, does the trainer show what she calls, does the camera see both, does nothing
   stand between, does the end bring the walk back softly? Repair what is wrong.
2. The room agrees with the live game where it matters for the training: where the learner and the trainer stand (`GYM_STAGE` in `world/gym.ts`), where the button appears (`content/gym-entry.ts`), and that the ways to it are free.
   Move the look's furniture only if it stands in the way of that; decoration may stay where it is.
3. Somebody runs on the treadmill, or the treadmill stands still and empty: one of the two, clearly.

**Your files**: `src/game/real/games/gym.ts`, `gym-takes.ts`, `exercises.ts`; `src/game/real/maple/r-gym.ts`, `src/game/real/rooms/gimnasio.ts`; the line `gym` in `src/game/real/rooms/plans.json`.

**How to look**: `node tools/real/games.mjs` (its first lines say how; the training alone, without the game), then in the game `["in","gym",45]`, `["js","window.__ew.game.modes.start('gym')",12]` and the buttons. The log said once
"game gym Error: game took too long" when rooms were changed quickly: find out when that happens and what the learner sees then.

**Done when**: a whole training is played twice in the look without a hitch, `fit_room.ts gym` says less than 1 m2 of either kind. First line of the report: `needs new light: gym` only if you moved something that stands fast.
