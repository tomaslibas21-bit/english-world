no new light

# Waiting in Puerto Colibrí and Maple Harbor

Round two, from `799e83f93`. I used the 70 minutes in the handover. I count the starts of gestures that the two players choose for themselves, including the poses on placement. A brief glance at a watch needn't last eight seconds. Requests from lessons, games and conversations have their own timing.

## Repairs, worst first

- **Hands behind the back.** In the rear phone views of both players the outer hand shows its knuckles. On the rig at rest the left and right palm normals along the body's forward axis were −0.997 and **+0.993**. Her outer hand could bend 51° from the line of the forearm. The two targets in `src/game/real/hero-move.ts` point opposite ways. The players use that file's own finger bones and shapes. The grips in `hands.ts` are for other people.
  - Turned both palms away with the pelvis, rested the right hand in the left with relaxed fingers and brought the shoulders back and down. Shared the turn with the forearm using the existing `twist` in `hands.ts`. Swung the arms around the hips. On exit his wrist could skip 228 mm in a frame in the autumn outfit as the arm went through the hip.
  - `npx tsx tools/real/waiting.ts` (also with `VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/waiting.ts`) checks both palms and wrists over 10 s. Maximum bends now 16.2° and 25.2°. In a separate 550-frame hold plus release with the phone studio's measured collision shapes for both towns, both normals had z below −0.98 at rest, worst wrist step 31 mm or less, minimum sampled clothing clearance 7 mm. A 1 mm grid through the posed hands at 90-frame intervals put the nearest surfaces within 3 mm in depth.

- **Hand on hip.** The choice of arm follows the sign of the weight shift every frame, even when the hand is already planted. A 60 Hz replay with clothes showed jumps up to 271 mm in a frame. In `hero-move.ts` I keep the side chosen as the hand goes up, let the elbow trail a little more and bring the wrist round to the side. In an 11 s hold with entry and exit, across both players and both towns, worst single frame now under 40 mm, wrist bend under 19° (was up to 48°). Added the weight change to `waiting.ts`.

- **Timing and setting off.** In a 10 Hz replay he started at 4.1 s and picked the counter rest 19 times running. A placement could follow another gesture after 1.7 s. Both started a gesture on the very frame a turn was requested or speed reached 0.04 m/s, while the figure was still catching up.
  - In `hero-move.ts` I count from start to start and remember the choice on placement too. After a counter rest they choose from the other gestures. Exclude the last choice after the autumn substitutions. Check the incoming speed, the turn still to make, a climb and a hand braced against a wall before starting. An interrupted gesture finishes releasing even after a very short step.
  - `waiting.ts` now covers the first moving or turning frame and eight minutes per player per edition split between street, counter, talking and repeated placement. 121 starts in all, no consecutive repeats, 8.1–22.4 s apart. This uses the inputs known to the game. It cannot anticipate a future key press.

- **Interrupted waits.** When a counter was lost (`rooms/inside.ts`) his wrist dropped 247 mm in the first frame of a slow step, hers 343 mm. A request to put the phone to the ear (`cinematic.ts`) erased the waiting pose outright, moving a hand shading the eyes 798 or 740 mm in one frame.
  - In `hero-move.ts` I keep the counter point relative to the body while the arm drops, and let the requested gesture take over as the waiting one releases. A phone already in the hand stays there. In the 60 Hz replay both first steps are now under 5 mm. `waiting.ts` follows the wrists through the next 40 frames too, including a change from reading the phone to answering it.
