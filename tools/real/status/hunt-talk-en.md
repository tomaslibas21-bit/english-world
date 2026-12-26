no new light

# Maple Harbor conversations, second round

I used the 50 minutes and English edition in the assignment. Base `origin/realistic-sample` at `edb71bce7`. Maple Harbor's own speakers are in `src/content/npcs.ts`. I used its Lithuanian interface, the cinematic style and both the ordinary and doubled in-game text scale. I treated a control as reachable if the player can bring it into view and press it, including by scrolling its own panel.

## Findings

1. **The reply disappears at large print.** I mounted the game's Conversation with a Sunny Cup session (`s72-cafe`), translation and pronunciation on. At 844×390 and 200% the typing row ended at y=459, outside the clipped card. Only 7 px of the answers remained. At 1024×768 and 1280×720, even without typing, the microphone hint took the whole answer area. The examples, help and retry choices had just 4 px. I saw the cutoff in Chromium and measured the grid and scroll areas at all ten sizes.

   In `src/game/real/ui/look.css` I reserved space for answers, let the microphone explanation and controls scroll when needed, and started the sideways typing controls at the field and Send. The card now respects the sideways phone's top and bottom safe areas. The 200% answer window measured 74 px on the sideways phone and 124 / 102 px at the two wider sizes. I repeated 140 measurements (ten sizes, two scales, scene, speaker, answer, typing, hint, mistake, end) with no card overflow. `GAME_PORT=5312 node tools/real/check_talk_card.mjs` also hit-tested the controls in 40 layouts, including Send, and found at least 44 px of answers in each. This uses a real session in headless Chromium and sets the text scale directly.

2. **Two conversations aimed at empty space.** Matching the lesson hosts and game actors to the cinematic room plans found exactly two missing primary speakers. The gas station had `tienda` where `s71b-gas` calls Dot, and the pool hall had `memo` where `x01-pool-hall` calls Tina. Inside prepares people by the plan ID and hides them when the game has no matching actor. The camera could still aim at the invisible actor.

   I mapped just those entries in `src/editions/en/game/real/rooms/room.ts` at their original coordinates and used the existing Dot stand-in in `src/game/real/rooms/guests.ts`. Tina uses the ordinary female stand-in. The repeated host comparison found no missing primary talk IDs. Across 160 camera samples in these two rooms, no cut face or blocked eye or mouth ray. The TypeScript check passed.

3. **Changing speakers moved the seated learner.** In `s34-meeting` Kate and Paul take turns. Each line calls `aimTalk`, which changes the ID used to select the learner's chair in `Inside.draw`. The two entries at x=7.6 and x=9.6 made the seated learner move two metres between lines. In Maple Harbor's `src/editions/en/game/real/rooms/linea.ts` both now refer to the same chair opposite Kate. The speakers keep their own chairs. I checked the shared coordinates and projected all seven office speakers in both directions. No head was clipped and no ray to eyes or mouth was blocked in those 560 samples. TypeScript passed.
