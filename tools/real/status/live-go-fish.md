no new light

# Go Fish at Dan and Nora’s table

I used the fetched `mh/live` commit `818e6b94` as the base. I took “step aside” to mean putting both near chairs away for the round and restoring them on exit. The room kit’s `part` flag separates the two chairs and supper without changing any fixed shape. The table in this house is 0.76 m high, so that is where the cards belong. The game keeps its own projection and controls.

The mode now reports the hands, pond, pairs, speaker, listener and the progress of a transfer or landing. The game owns the shared card atlas and the clock. The view is null outside play.

I compared the 14,827 packed pieces before and after the tags, excluding the tag itself. The positions, materials, texture coordinates and light-map rectangles match. All 14 tests in `npx vitest run tests/gofish` passed.

The cinematic game now uses the seated hosts and the learner’s own figure, a central cane chair and a cloth over the oak table. Both sides of the cards use the existing atlas. Pairs move into three piles. Leaving releases the posed arms, returns the hosts to the room and puts the chairs and supper back.

A scratch check played 12 seeded deals across all three decks. It counted exactly 20 meshes in each of 1,605 sampled table states, including draws, passes and pair landings. The lowest card was 0.1 mm above the cloth. Disposing the table left the test scene empty.

A bar grip closed the fingers through the paper. I changed the hold and checked the posed finger chains in the fan’s local coordinates for Dan, Nora and both learners. Thumb tips lie 7–13 mm in front of the centre plane and the other fingertips lie 9–19 mm behind. This checks bone positions, not every skin vertex.

TypeScript passed on the first scene version. The first full phone launch timed out during startup after ten minutes on software rendering. I am also testing the live mode and overlay with just the interior loaded, following the look’s sample game runner.
