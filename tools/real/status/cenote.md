# West of the town: the cenote, the ruins, the way there (and the grotto: grotto.md)

`src/game/real/west/`: `plan.ts` where everything is and how high the ground lies · `ground.ts` · `green.ts` what grows, the grass ·
`cenote.ts`, `ruins.ts` · `surfaces.ts` · `west.ts` puts it together. A page of its own: `real-west.html` (`?walk`, `&tier=phone`, `&light=0`);
pictures: `tools/real/west.mjs`; the light: `tools/real/west-export.mjs` (its head says how to go on).

Done
- The meadow, the white path, the low jungle round the cenote and the ruins, grass.

- The hook in the game: `west/hook.ts` (`Out`; `cinematic.ts` holds it as `outing`; in the browser `__west`): fetched from x < -20 on (or at once
  when one is put down there or is in the grotto), made in steps, put into the stage's group, the far country's floor cut out under it
  (`FAR_CUT`), the far shade drawn once more. Out there: feet on the treads (`treads` in plan.ts), the camera asks `west.view` too, people take
  `west.field`'s light, the eyes `west.bright`, the castillo's summit camera (the game's own `RuinsSummitView`). Dark until it is there if
  somebody is put down out there before; the game's own look if it can't be made.
- In the game: `tools/real/west-game.mjs` (its head).

Open
- The cenote itself, the ruins themselves, their light.
