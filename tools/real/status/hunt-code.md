# Reading the code for what will break (first round, 25 December)

Astra's audit, looked through and changed in a few places before it was taken in. All files without a longer path are in `src/game/real/`.

Mended, worst first:
- **A start that is interrupted** (graphics context lost while the town is being built, a failed stage, leaving before it stands) no longer leaves anybody waiting: `src/game/Game.ts` (`startLook`), `cinematic.ts`, `early.ts`. When nothing at all has got on for two minutes
  the game draws its usual look; a context that stays lost for 15 s shows the "try again" note.
- **Files** (`line.ts`): a request that hangs is given up when nothing at all has arrived for a minute, whichever file it belongs to. On a slow line everything may take as long as it needs. (The audit's own 12 and 30 second limits per file would have stopped the game at 3 Mbit/s.)
- **Doors**: a room that was asked for earlier can no longer replace the one a learner is in; leaving, another door or 50 s in which nothing gets on end the work; what was half made is let go (`rooms/inside.ts`, `rooms/room.ts`). A room that isn't ready is dark for eight seconds at most.
- **What stayed on the card**: film, far shade, mirrors' cubes, skeletons, the cave's surroundings, the learner's listeners from every room (`stage.ts`, `squeeze.ts`, `grotto/`, `shaders/warm.ts`).
- **Phones**: smoothing only as far as half floats allow it (`halfSamples`), the look only where 4096 pictures and half floats exist, else the usual look.
- **Hands**: keys held when a sheet opens, the window loses the focus or somebody types; Space and Enter on a button; the thumb's stick and a second finger; a phone turned round.
- **Time**: jumping and stopping are the same at 30 and at 240 pictures a second (`feet.ts`, `play.ts`); after a halt the clock goes on by 1/20 s, as in the game.
- **Small games**: left while loading, or a file that doesn't come: the game goes on (30 s at most), and it is offered again on the next visit.
- **Shaders**: points are only thrown away after everything that needs their neighbours has been read (`materials.ts`, `green/`, `surf/`).

`node tools/real/idle_makers.mjs`: makers that are called and never run (none today). `npx vitest run tests/real-*`: the tests that hold all this.

Open: `person.ts` and `folk.ts` can still wait for a file without an end; `real-w-kaanslab` uses all 16 pictures a phone allows; what only a browser can prove stands in the audit's list (28 steps), which `robot.mjs` and `through.mjs` go through piece by piece.
