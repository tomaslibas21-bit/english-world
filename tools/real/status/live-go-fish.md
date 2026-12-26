no new light

# Go Fish at Dan and Nora’s table

I used the fetched `mh/live` commit `818e6b94` as the base. I took “step aside” to mean putting both near chairs away for the round and restoring them on exit. The room kit’s `part` flag separates the two chairs and supper without changing any fixed shape. The table in this house is 0.76 m high, so that is where the cards belong. The game keeps its own projection and controls.

The mode now reports the hands, pond, pairs, speaker, listener and the progress of a transfer or landing. The game owns the shared card atlas and the clock. The view is null outside play.

I compared the 14,827 packed pieces before and after the tags, excluding the tag itself. The positions, materials, texture coordinates and light-map rectangles match. All 14 tests in `npx vitest run tests/gofish` passed.

The cinematic game now uses the seated hosts and the learner’s own figure, a central cane chair and a cloth over the oak table. Both sides of the cards use the existing atlas. Pairs move into three piles. Leaving releases the posed arms, returns the hosts to the room and puts the chairs and supper back.

A scratch check played 12 seeded deals across all three decks. It counted exactly 20 meshes in each of 2,675 sampled table states, including draws, passes and pair landings. I checked the actual vertices at tenths of each move and quarters of each landing. The lowest card was 0.1 mm above the cloth. Disposing the table left the test scene empty.

A bar grip closed the fingers through the paper. I changed the hold and checked the posed finger chains in the fan’s local coordinates for Dan, Nora and both learners. Thumb tips lie 7–13 mm in front of the centre plane and the other fingertips lie 9–19 mm behind. These are joint measurements. I have not tested every skin vertex. A free thumb sometimes hung lower than the two fingers that set the hand position, so each resting hand now measures its own lowest joint or tip and leaves room for the skin. Cards slide along the fan before turning out of it.

I used a scratch Playwright variant of `play_at.mjs` with dinner completed and a fresh profile in the house. The full town timed out at startup on the phone after ten minutes of software rendering. For the interior checks I loaded the real `Inside` room, cast, learner and game camera directly as in the sample game runner. The live game and overlay still handle the offer, buttons, mode and scoring. I skip most GPU draws between captures and step the game faster between moves. Both the 1280 × 720 desktop and the 428 × 926 touch viewport reached the first choice. The three seats were at the requested coordinates and all 17 chair and supper groups were hidden.

I reviewed the first deal at both sizes. On desktop the first render ran past the six-minute screenshot deadline, but the timeout capture completed with Dan, Nora and the seated learner at the table. On both screens the learner’s head hid most of the fan. I moved it to their right hand, set their pair pile a little farther right and lifted the print in shadow. These final adjustments were checked geometrically. The five-card fan now projects to x 243–302 and y 469–517 on the measured phone camera, clear of the head at x 176 and the controls below y 537. Both learner rigs reached the targets in 80 sampled poses each. The lowest measured finger point was 6 mm above the cloth.

I used the phone exit button at the first choice. The mode view became null, the table group vanished, all 17 hidden groups came back and the hosts returned to their room positions. The picture showed both near chairs, supper and the learner on foot again. I started a second game, chose a card and a host, drew from the pond and answered the hosts with the live buttons.

TypeScript passed twice. The cinematic Vite build succeeded with one unrelated warning about `wheel-kit.ts`. The built scene chunk measured 4.28 KB gzip before the final hand and print adjustments. The first `npx vitest run tests/real-` passed 41 of 44 tests. Three town construction tests hit their 60 s timeouts with both software renderers running. I am repeating this suite with one worker.
