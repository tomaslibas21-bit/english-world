no new light

# On the way to a chair · round 2

## Inventory before repairs · 799e83f93

I counted a seat when the cinematic learner actually sits. I checked the 26 room
specs of each edition, the shared room plans, the two sets of situations and the
player's pose changes. Both towns use the same positions, in metres (x, z).
I took the 70 minutes in the request as the limit.

| Room | Talk or action in Puerto Colibrí / Maple Harbor | Learner's chair | How it worked |
| --- | --- | --- | --- |
| the-pier | s84-date, Camila / Emma (`emma`) or Santiago / Sam (`sam`) | (0, −2.53), 0.485 high, facing north | From wherever the player speaks, normally (0.66, −2.3), straight towards (0, −2.93) as the hips sink back. Same chair for either date. |
| office | s34-meeting, Sofía / Kate (`kate`) | (7.6, −4.72), 0.48 high, π + 0.15 | From the meeting approach (8.6, −4.35) or the player's own position, straight towards (7.54, −5.12). |
| office | s34-meeting, Pablo / Paul (`paul`) | (9.6, −4.72), 0.48 high, π − 0.20 | When he speaks, the destination changes to (9.68, −5.11). A secondary speaker in the same meeting. |
| library | reading, chair-0 | (2.7, −1.6), −0.82 rad | Walk to (1.38, −0.37), then the separate reading scene places the reader directly on the cushion. |
| library | reading, chair-1 | (4.1, 1.1), −1.95 rad | Walk to (2.43, 0.43), then the same immediate placement. |

Only `pier.ts` and `linea.ts` in the two room directories define `RoomSpec.chairs`.
The other dinners, interview, clinic, bank and salon have no learner sitting
transition. A seated host or a waiting guest doesn't make the learner sit.
`s89-video-call` is on the phone. The library has no conversation host but is
explicitly in the brief, so I included its reading action. Outdoor benches,
rides and minigame poses such as lotería aren't room conversations.

## Findings

1. **Through the table at El Muelle.** In `rooms/inside.ts` the old 1.1 s
   interpolation aimed the standing root 40 cm ahead of the chair. That's
   17 cm *inside* the 74 cm radius top at (0, −3.5). The 0.85 s sit in
   `hero-move.ts` already moves the hips back 40 cm. The two motions started
   together, with no free side or turn. Getting up reversed the straight
   interpolation over 0.9 s. The office leaves only 48 cm from the chair
   centre to the desk, before subtracting the cushion and legs.
2. **Changing seats mid-sentence.** `Game.aimTalk` changes the active speaker.
   `cinematic.ts` passes that id to `Inside.draw`, which replaced the chair even
   when fully seated. Switching between Kate and Paul moves the hips 2 m
   in one frame. It should be possible to look at the other speaker in place.
3. **Library.** `games/reading.ts` applies its reading pose immediately in
   `Inside.play`. Neither the entry nor the exit uses the conversation code.

## Repairs and checks

- **One meeting, one chair.** `rooms/inside.ts` keeps the first chair while
  the conversation continues. Replayed the selection with the room's own
  chairs for Kate → Paul → Kate. The two jumps were 2 m each and are now
  both zero. The active speaker still directs the gaze and the talk camera.
  Type check clean.

## Through the table on the way down and up

Before, the standing root went straight to (0, −2.93) at the pier, 17 cm into the round top. The hips were down at .85 s while the root was still moving at 1.1 s. At the office the approach started in the aisle between the chairs, with no turn. In rooms/inside.ts and rooms/seat.ts the actual plan, obstacles and other people now decide which side to approach. For a long route melt.ts cuts to the last steps. The learner reaches for the rail, opens a gap, turns, sits and slides in. Reverse the same path to leave. Both editions of rooms/pier.ts and rooms/linea.ts name just the existing chair pieces so they move together. No new geometry.

In hero-move.ts the existing sit and hand controls now also carry the feet with the chair. A planted foot in the first attempt let the shin cut 77 mm through a moving leg. tools/real/check_seat.ts now gives at least 17 mm clearance for that joint model and 17 mm to the table. Checked forward and back at 60 Hz with both learners in es and en, including a person on the usual side. Table times 2.10–2.36 s, peak walk 1.50 m/s. TypeScript clean. Render review and connecting the separate reading scene are next.

### The camera on the way back

The first pier film lost sight of the feet on standing up. A visibility test starting near the hips saw the chair's own backrest and switched to the high fallback. In `rooms/seat.ts` I test from the chest and head while framing the whole body. Replayed Camila at 30 Hz, inspected frames every .2 s. The eye stays at (2.59, 1.82, −1.80) throughout both movements, with a cut to the conversation and back. No flight through the guest. TypeScript clean.

### Library armchairs

On `readingSeat.arrive` the game's player moves 1.62 m in a frame. The old reading film put the learner straight into the book pose. In `rooms/inside.ts` I now begin from the last visible approach. The reader and book take over when the shared sit in `rooms/seat.ts` has finished. The armchairs stay put. On leaving, stand and walk out facing the aisle. The first test film showed a heel disappearing under the cushion when the book went away. The extended leg check measured 27 mm of overlap on chair 1. With both feet guided through the change of pose the minimum is 47 mm clear on both chairs, 2.41 s each. Both editions, both learners, 60 Hz. TypeScript clean.

`tools/real/seat_rows.mjs` runs the real room renderer and `Inside.draw` / `Inside.play` at 30 Hz for both learners and phone proportions, saving every sixth frame outside the repository. It includes the book and the return to walking. I saw the man stand with both shoes still in front of the blue armchair. The rows for the other combinations are being checked too.

### Sitting with the book

The shoes were clear but the change to reading lowered the clothes 60–79 mm in a frame. When walking took over again, the leg solver still tried to reach from the book pose's different origin. Lowest clothing at that instant was 345 mm from the floor on a cushion 440–460 mm up. Measured the transformed vertices of the real phone meshes. In `games/reading.ts` I fitted the hips to the cushion and moved the book with them. In `hero-move.ts` the cushion now supports the fully seated pose. The two handoffs move the lowest clothing at most 13 mm vertically. No vertices below the 440 mm cushion core or inside the arms in either learner's rerun. Also corrected the sample camera's aspect in the portrait test. TypeScript clean.

### What joint centres missed

I added `--skin` to `seat_rows.mjs`. It checks skinned vertices of visible clothes and skin below the shoulders at 30 Hz against the hard surfaces and simple fits of the curved rails. This is a second test alongside joint spacing, not a triangle-by-triangle guarantee. At Camila's table his forearm crossed the rim by 14 mm. Both learners put fingers inside the arm of the chair, and the woman's shorts reached 15 mm into its board. In `rooms/seat.ts` the last slide takes .45 s, leaves 33 cm for arms at the pier and allows for the 45 mm pad. In `hero-move.ts` the fingers come down onto the rail from above. In the pier rerun the table, leg and board overlaps were gone, the last fingertip within 2 mm of the curved rail. I added a few more mm of lift for that contact. Both 60 Hz runs and type check clean.

### The phone panel

The conversation camera can crop a face shot and ease the picture aside for the text. Replaying that framing on the moving learner put feet as far as 280 CSS pixels below the open panel area on a 390 × 844 phone. In `rooms/inside.ts` I cut straight into the available rectangle during the movement and use its full height. With the four screen and panel sizes in `tests/es/talk-face.test.ts`, projecting the crown and two points per foot at 60 Hz now gives zero misses, either learner at either table. `seat_rows.mjs --panel` checks the same points with the real camera on portrait and landscape phones. TypeScript clean.

### Tight turns

Tested 96 starts per conversation partner, including the other side of a table, and stopped a second into each movement. Facing every short segment could spin the shoulders at 11.49 rad/s. In `rooms/seat.ts` the learner turns toward the rail over the last step. Maximum 5.43 rad/s at 60 Hz and 5.42 at 30 Hz, with speed below 1.6 m/s. The interrupted 30 Hz round trips are in `check_seat.ts`, including return to the same point and restoration of the chair. Both towns pass. TypeScript clean.

### The floating book

In the two portrait reading rows at the second armchair in Maple Harbor, the fingers were still approaching a book already in the air. `HandAt` takes .30 s to apply the grip and .42 s to move to its rest. `games/reading.ts` now completes the initial grip on the cut into reading. Later page turns keep their timing. Replayed `HandAt` at 20, 30 and 60 Hz. At the first frame the grip went from 17%, 11% and 6% to 100% in all three runs. No type errors.

### The glass door at the meeting table

The first office film showed the arm of Sofía / Kate's chair meeting the edge of the glass door, then a camera change halfway through the turn. The game plan omits this open leaf. I checked the chair's far arm against the axis of `leafAt` in `linea.ts` with 26 mm for the door and 20 mm for the rail. Pulling 65 cm straight back gave 46 mm overlap.

`rooms/seat.ts` now reads the room's tall obstacles including the door posts. The long way round takes a soft cut to the free side, then the pull angles away from the door. It has a view from that side too. The full turn now clears the door by at least 45 mm in `check_seat.ts`, for both learners and both editions, with 27 mm or more between the leg and the chair. From the last step to settled takes 2.43 s. Projected both learners into the four phone and desktop panel sizes again. No misses. The shorter office pull also caught fingers at both chairs when letting go. I matched the length to the pier pull and added door and triangle counts to `seat_rows.mjs` to check the film.

### A shoe and sweater against the chair

In Maple Harbor the right shoe crossed a chair leg by 13 mm during the diagonal pull, despite the knee and ankle clearing. The woman's thick sleeve was 15 mm into a rail when seated. I measured forearm, shoe and fingertip vertices with the two learners at Kate's and Paul's chairs. In `hero-move.ts` I brought her elbows in and hands farther along the thighs, and lifted the hand approaching from that side. In `rooms/seat.ts` the first toe waits for the leg to pass. In the first rerun, zero sleeve contacts, a brief 3 mm overlap with the shoe and 5 mm with one fingertip. I gave these another 5 cm sideways at the start of the step and a higher arc on the partial grip. In both sets of 60 Hz runs minimum leg clearance by the glass went from 27 to 68 mm, and the other chairs still pass. Type check clean.

### Last picture of a long return

At Kate's table, the last walking step of the return is 1.7 m from the game's position. I found that `rooms/inside.ts` had already changed to the walking camera by the time it captured that step for the fade. It now renders through the last step before releasing the chair. A walking input partway through standing can take control immediately with the same short melt. Leaving without movement plays the full reverse. `seat_rows.mjs` now checks that the camera is still there at the cut, with `--move` to try an early exit. TypeScript clean.

### Elbow room

There was still a contact with the door on frame 63 in Maple Harbor. The chair cleared, but the man's outer elbow reached into the door post as he sat. Allowing 76 mm around the joint and 26 mm for the door measured 24 mm of overlap at 2.15 s. `rooms/seat.ts` now angles farther away through the turn. At 60 Hz the arm clears by 62 mm for him and 124 mm for her. The rail still clears by 45 mm. `tools/real/check_seat.ts` now includes the shoulder and elbow in the door check. The new camera also brings the wide phone peak here down from 552,942 triangles to 398,460.
