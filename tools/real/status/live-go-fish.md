no new light

# Go Fish at Dan and Nora’s table

I used the fetched `mh/live` commit `818e6b94` as the base. I took “step aside” to mean putting both near chairs away for the round and restoring them on exit. The room kit’s `part` flag separates the two chairs and supper without changing any fixed shape. The table in this house is 0.76 m high, so that is where the cards belong. The game keeps its own projection and controls.

The mode now reports the hands, pond, pairs, speaker, listener and the progress of a transfer or landing. The game owns the shared card atlas and the clock. The view is null outside play.

I compared the 14,827 packed pieces before and after the tags, excluding the tag itself. The positions, materials, texture coordinates and light-map rectangles match. All 14 tests in `npx vitest run tests/gofish` passed.

Still to do at this checkpoint are the cinematic scene, both play-throughs and final checks.
