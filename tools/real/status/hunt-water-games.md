no new light

# Water games, round two

## Repairs

- **Both towns, a second trip to the open sea.** Leave, head out again within 40 seconds and keep playing. The first trip's timer disposed of the sea, boat view and islands in use. A failed sky request also kept the old drawing on subsequent trips. In `src/game/real/sea/run.ts` each new view cancels the pending disposal when it first draws, even on a cache hit. Allow a new visit to retry a failed load and release the cache on leaving even during loading. I exercised the module's cache with a stand-in renderer and a controlled clock. With the second trip at 25 s, firing the timer at 40 s changed ready to false and disposed the scene once before the fix. Now it stays ready, with one load and no disposal until idle. Failing the sky, leaving and coming back online also changed from unavailable to ready.

## Scope and checks

- Base `edb71bce79f405eedb5cb25ae73be2b6dc276895`, fetched from `origin realistic-sample` in the original checkout (only main has a tracking ref). I followed the requested 50 minutes and the round-two push rules. No `tomas.md` in the briefs. I took “both games” to cover each activity wherever its edition enables it. Both have the bay and open sea. Surf school, the ball game, grotto and guided snorkelling are enabled in Puerto Colibrí. Maple Harbor has a physical pool in the cinematic town.
