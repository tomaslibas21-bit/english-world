no new light

# Maple Harbor table games

Base: fetched mh/live at 818e6b94. I used the requested 50-minute window, the worktree at /workspace/look and the branch hunt/live-table-games. I take a run to mean reaching the result or the normal return to walking for a mode with no score. The supplied mode drivers supplement testing of the live buttons. The café conversation prerequisite is seeded in local test progress. Game UI is in the learner's language, in-world labels in English.

## First repair

The live barista menu has blueberry_muffin (required by Jessie) and cinnamon_roll. Both were missing from the pastry board, so picking one could call clone on an absent position. Added both and matched the live drink and milk IDs, including Aaron's hot_chocolate, which has no milk step. Only loose items change.

## Pool hall

Both movable cabinets now use CABINET_ANGLE (-15 degrees) for the controls, hands and camera, matching the approach and footprint. Fixed low-detail room geometry stays baked.

Tina has no entry in cast/people.ts at this base, so Talkers.get("tina") cannot supply a player. Previously the scene still hid the stand-in and SHOT_VIEW.ready could wait forever for that player's backswing. Use the existing Nora rig as a stand-in and let the shot proceed if no rig loads. No changes to the cast or rules.

## Leaving a game

The pool hall plan still lists Memo and the live actor is Tina. The cinematic scene now positions the stand-in at TINA_HOME while idle and hides Memo during the match. The model loads independently so it cannot hold up the table. On interruption the café resets loose lids, ice, pastries and Mia's pose. Karaoke releases guest props and restores the room camera state. The reading hand queued two turns at 60 Hz and four at 120 Hz for a single leaf because each frame in the first 30 ms started another reach. It now queues once when the turn starts, and the reader returns to the book after a glance.

## Checks

I used the supplied live launch setup with VITE_WORLD_STYLES=1, VITE_BOOK_REVIEW=1, VITE_BOOK_PROFILE=em-lt and VITE_RADIO_FILES=/__files/em-lt. I also used a server on port 5312 to allow the symlinked font path. The default headless tools exceeded their time limits. I loaded a returning learner in Chromium and exercised the live controls while the cinematic startup image was still up, with background draws suppressed and game ticks accelerated. These are control and state checks only. The startup image was still visible at 428 × 926 so I cannot sign off framing, hand contact, visual continuity or normal walking from that run.

| Game | Computer | Phone |
| --- | --- | --- |
| Billiards | Still to check a full rack | Woman, solids. Reached Tina's win on the eight in the near left corner, 6 learner shots, 3 sunk, 8/8 calls understood. Rotated to 926 × 428 and back. Used the live ball and pocket buttons with debug aim and shot power. Check rendered poses. |
| Arcade | Still to check the return | Pool prompt, play, score, return and exit worked. All five menu button centers reachable. Games started rose from 0 to 1. Returned to (3.94, 3.60) by Pool. Still to check the driving cabinet. |
| Barista | The café prompt appeared at desktop size. Full shift still to check. | Used the café prompt and started with the live start action. Matched Rosa, Ben, Chloe and Aaron, including the $3.50 hot chocolate without milk. Check the last orders. |
| Karaoke | No music available at (4.2, 2.8) in Sunny Cup. No song prompt. | Check with a catalog. |
| Reading | At 1280 × 720 with the same touch profile, chair 1 opened from its prompt. Back and Stand up returned to (2.43, 0.43). Check the seated pose. | Changed from pool hall to library. Sit and read took chair 0. Closed Book FM with Back, then Stand up returned to (1.38, −0.37) with no active mode. |

The chair could be tried with the requested flags. Book FM reported that books could not load, so I could not compare a selected title with the prop. The cinematic view receives only a chair index and shows generic English pages.

The first npx vitest run tests/real- passed 40/44. The door loop and three whole-town comparisons timed out. Longer timeout rerun in progress. TypeScript was clean and the world-styles build passed. A second Vite build after the reading fix also passed, skipping the public asset copy.

In Chromium I ran baristaThings with the real geometry and picture packer, supplying a simple material. Both tiers made 37 objects, including all four food choices, with room left on the sheet. I inspected both sheets at full size. The Sunny Cup name ran into the edges on the brown and white badges. The last fix constrains both to 84% of their width.
