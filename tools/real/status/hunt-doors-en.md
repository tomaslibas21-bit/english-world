no new light

# Maple Harbor doors, second round

I used the 50 minutes and the English edition in the assignment. Base `origin/realistic-sample` at `edb71bce7`. I counted all 26 plans, including the library and town hall. I treated “everybody” as every listed speaker, including alternatives for the same chair. The test tools use `VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/…`. The room server needs `REAL_EDITION=en` as well. There was no tomas.md in the hunt folder.

## Checks

- `reach.ts` found a way from the spawn to every listed approach (43 in 26 plans) and to every exit. This is the game's route finder with the plan and the look's extra boxes.
- `check_camera.ts` stopped before the first room with “Cannot read properties of undefined (reading 'DEV')”. In `src/game/real/six.ts` I put the existing test for a browser location first so that Node never needs Vite's settings. The camera check now gets to the rooms. The browser setting and lighting are unchanged.
