no new light

# Go Fish at Dan and Nora’s table

I used the fetched `mh/live` commit `818e6b94` as the base. I took “step aside” to mean putting both near chairs away for the round and restoring them on exit. The room kit’s `part` flag separates the two chairs and supper without changing any fixed shape. The table in this house is 0.76 m high, so that is where the cards belong. The game keeps its own projection and controls.

The mode now reports the hands, pond, pairs, speaker, listener and the progress of a transfer or landing. The game owns the shared card atlas and the clock. The view is null outside play.

I compared the 14,827 packed pieces before and after the tags, excluding the tag itself. The positions, materials, texture coordinates and light-map rectangles match. All 14 tests in `npx vitest run tests/gofish` passed.

The cinematic game now uses the seated hosts and the learner’s own figure, a central cane chair and a cloth over the oak table. Both sides of the cards use the existing atlas. Pairs move into three piles. Leaving releases the posed arms, returns the hosts to the room and puts the chairs and supper back.

A scratch check played 12 seeded deals across all three decks. It counted exactly 20 meshes in each of 1,605 sampled table states, including draws, passes and pair landings. The lowest card was 0.1 mm above the cloth. Disposing the table left the test scene empty.

Browser play-throughs and final checks are in progress.
