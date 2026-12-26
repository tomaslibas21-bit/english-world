no new light

# Waiting in Puerto Colibrí and Maple Harbor

Round two, from `799e83f93`. I used the 70 minutes in the handover. I count the starts of gestures that the two players choose for themselves, including the poses on placement. A brief glance at a watch needn't last eight seconds. Requests from lessons, games and conversations have their own timing.

## Repairs, worst first

- **Hands behind the back.** In the rear phone views of both players the outer hand shows its knuckles. On the rig at rest the left and right palm normals along the body's forward axis were −0.997 and **+0.993**. Her outer hand could bend 51° from the line of the forearm. The two targets in `src/game/real/hero-move.ts` point opposite ways. The players use that file's own finger bones and shapes. The grips in `hands.ts` are for other people.
  - Turned both palms away with the pelvis, rested the right hand in the left with relaxed fingers and brought the shoulders back and down. Shared the turn with the forearm using the existing `twist` in `hands.ts`. Swung the arms around the hips. On exit his wrist could skip 228 mm in a frame in the autumn outfit as the arm went through the hip.
  - `npx tsx tools/real/waiting.ts` (also with `VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/waiting.ts`) checks both palms and wrists over 10 s. Maximum bends now 16.2° and 25.2°. In a separate 550-frame hold plus release with the phone studio's measured collision shapes for both towns, both normals had z below −0.98 at rest, worst wrist step 31 mm or less, minimum sampled clothing clearance 7 mm. A 1 mm grid through the posed hands at 90-frame intervals put the nearest surfaces within 3 mm in depth.

- **Hand on hip.** The choice of arm follows the sign of the weight shift every frame, even when the hand is already planted. A 60 Hz replay with clothes showed jumps up to 271 mm in a frame. In `hero-move.ts` I keep the side chosen as the hand goes up, let the elbow trail a little more and bring the wrist round to the side. In an 11 s hold with entry and exit, across both players and both towns, worst single frame now under 40 mm, wrist bend under 19° (was up to 48°). Added the weight change to `waiting.ts`.

## Findings under test

- **Timing.** Placement uses a separate selection from the later gestures and doesn't record it in the history. The counter can then have only one candidate, even if it was the last gesture. The first wait can be as short as three seconds.
