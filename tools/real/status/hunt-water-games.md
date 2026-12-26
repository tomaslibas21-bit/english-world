no new light

# Water games, round two

## Repairs

- **Both towns, a second trip to the open sea.** Leave, head out again within 40 seconds and keep playing. The first trip's timer disposed of the sea, boat view and islands in use. A failed sky request also kept the old drawing on subsequent trips. In `src/game/real/sea/run.ts` each new view cancels the pending disposal when it first draws, even on a cache hit. Allow a new visit to retry a failed load and release the cache on leaving even during loading. I exercised the module's cache with a stand-in renderer and a controlled clock. With the second trip at 25 s, firing the timer at 40 s changed ready to false and disposed the scene once before the fix. Now it stays ready, with one load and no disposal until idle. Failing the sky, leaving and coming back online also changed from unavailable to ready.

- **Abandoned word gates in both towns.** Turn back with a question ahead, then start again. On both tiers the old four buoys stayed visible after the question was closed. Starting a gate at the same place gave eight coincident buoys for three answers. `real/sea/marks.ts` now keeps only crossed gates as the camera passes them, and `real/sea/run.ts` clears the markers on leaving. `node --import tsx tools/real/check_sea_marks.ts` now counts 4 → 0 → 4, then three new answers and one passing answer with just one green panel. It also checks clearing the course mid-pass.

## Scope and checks

- Base `edb71bce79f405eedb5cb25ae73be2b6dc276895`, fetched from `origin realistic-sample` in the original checkout (only main has a tracking ref). I followed the requested 50 minutes and the round-two push rules. No `tomas.md` in the briefs. I took “both games” to cover each activity wherever its edition enables it. Both have the bay and open sea. Surf school, the ball game, grotto and guided snorkelling are enabled in Puerto Colibrí. Maple Harbor has a physical pool in the cinematic town.
- `VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_water_games.mjs` uses the actual surf and rally rules, with Game.loop's 50 ms step cap. 12 seeds at 15 and 60 fps, answering after 0.8 game seconds, reacting after 0.5. At each rate, beginner 48/48 commands, advanced 72/72. Every successful ride, early fall and late miss reached “over”. Both input types completed the 90 s rally without dropping and ended after three deliberate drops. Shortest hit interval 400 ms on keys, 500 ms on touch. Shortest lead from direction cue to window 1.16 s. Keyboard hits total 177 at both rates, touch 180 vs 182 (15 vs 60). Time is rounded at contacts and the final cutoff. I kept shared rules unchanged. These checks cover logic independent of learner appearance and screen size.
