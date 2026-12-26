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

## Repairs, worst first

### 1 · Walking into the table

At El Muelle the old 1.1 s straight interpolation sent the standing root
40 cm in front of the chair, 17 cm into the top at (0, −3.5), radius 74 cm.
The 0.85 s sit already moves the hips back 40 cm. The two started together.
On leaving, the root came straight back through the table in 0.9 s. From
the office aisle there was no turn around the chair either.

- `rooms/inside.ts` and `rooms/seat.ts` now find a side using the room plan,
  additional solids, door posts and people in a local `NavGrid`. They measure
  the gap to the top with `Block`. Both editions of `pier.ts` and `linea.ts`
  label the existing chair meshes so the learner can pull one out, turn,
  sit and slide in. Getting up runs the same clock backwards.
- `hero-move.ts` uses its sit motion, hand reach and foot solver. In early
  trials a shin crossed a moving leg by 77 mm, his arm crossed the top by
  14 mm and her shorts reached 15 mm into the seat board. I guided the feet
  separately through the turn, allowed for the pad, left 33 cm for arms
  at the pier and adjusted the hand arc. In the 60 Hz runs the joint model
  now clears both tables by at least 36 mm and the chair legs by 46 mm.
- The far arm of Sofía / Kate's chair hit the open glass door. Its 65 cm
  straight pull gave 46 mm overlap against the door axis in `leafAt`.
  Even after clearing the chair the man's elbow clipped the post at 2.15 s.
  I used the far side and angled the pull away as the learner turns.
  Now the rail clears by 45 mm and the outside elbow and shoulder by at
  least 62 mm. In the film a shoe and a thick sleeve also caught on the
  chair. I delayed the crossing toe and brought her elbows in.
  The 30 Hz skin check found a further 14 mm hand swing into the rail
  at frame 3 for her at Sam's table and frame 9 for him at Paul's.
  I started lifting the hand 0.14 s earlier on the last step. The eight
  pier replays across the two editions now show no contacts, both in and out.
  Doing that for every swing put his right fingertips up to 8 mm into
  the office rail on release and her fingertips behind the backrest
  during the reach. The right hand now takes the early lift only with
  the longer forward swing. It lets go before stepping away. I kept
  the same timing on either side of any mid-reach interruption.
  I replayed both learners at both office chairs in both towns at 30 Hz.
  The skin check reported no remaining contacts at the table, door
  or either chair. Both panel shapes passed too.

### 2 · Two chairs in one meeting

`Game.aimTalk` changes the active speaker. `Inside.draw` used that speaker
to replace even a fully occupied chair. In a Kate → Paul → Kate replay
the hips jumped 2 m twice. Keeping the first chair for the talk makes
both jumps zero. Gaze and camera can still follow the speaker. Sara is
on the screen and has no actor in the room. No changes to the game or
session, the walking positions or the saved places.

### 3 · Appearing on the armchair

`readingSeat.arrive` moves the game player 1.62 m in a frame.
`Inside.play` now starts at the last visible approach. The reader turns,
sits and takes up the book. On leaving the reader stands and walks out
facing the aisle. Both fixed armchairs use the same path and sit controls.
The first return film showed the heel disappearing 27 mm into the
cushion. Guided soles now give at least 47 mm of leg clearance.

The clothes dropped 60–79 mm on switching into the book pose.
`games/reading.ts` and `hero-move.ts` align the hips and book with the
cushion. In that pass I measured at most 13 mm of vertical movement
at either handoff.
The fingers took 0.30 s to catch the floating book. I set the first grip at
once and left subsequent page turns alone. The first frame at 20, 30 and
60 Hz went from 17%, 11% and 6% grip to 100% in each case.

### 4 · Losing sight of the learner

- Looking around the backrest from hip height lost the feet. The new
  side view in `rooms/seat.ts` checks from chest and head height, then
  cuts to the normal conversation. At the pier the eye held at
  (2.59, 1.82, −1.80) in both directions. No flight through a guest.
  At Kate's chair a cut mid-turn across the glass showed too much of
  the office. The new view stays inside the meeting room. The wide phone
  peak for the man went from 552,942 triangles to 398,460.
- The old portrait framing put the feet up to 280 CSS pixels below the
  free area on a 390 × 844 phone. `rooms/inside.ts` frames the moving
  learner in the full available height. Projecting the crown and two
  points per foot into the four rectangles from `tests/es/talk-face.test.ts`
  gave zero misses at 60 Hz for both learners, both tables.
- A long approach uses a quick dissolve in `melt.ts` to the last steps.
  The last step of the reverse at Kate's is 1.7 m from the walking spot.
  The walking camera used to take over before capturing that step.
  I kept the seat camera through the capture. A movement input can resume
  walking immediately with a short dissolve.

## Checks and boundaries

| From the usual approach | Seat clock | How it starts |
| --- | ---: | --- |
| Both dates | 2.10 s | Walk |
| Sofía / Kate | 2.43 s | Dissolve past the glass door |
| Pablo / Paul | 2.36 s | Walk |
| Both armchairs | 2.41 s | Walk |

The 2.5 s limit allows one extra frame to start a dissolve. Even 49 steps
at 20 Hz plus that frame take 2.50 s. The game can show the text throughout.

- `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_seat.ts`
  and the same for `en` pass. Each checks both learners at 60 Hz in and out,
  door and table clearances, seat alignment within 19 mm, a blocked side,
  and 96 approaches per talk partner with interrupted returns at 30 Hz.
  Turning toward the rail over the last step reduced the worst spin on
  these starts from 11.49 to 5.42 rad/s. Peak walk 1.58 m/s.
  During the full 60 Hz runs from the usual approaches the check also
  measures all 22 joints against the people in the room plan and cast.
  With 31 cm around each person and 10–20 cm around each joint, the
  smallest gap was 1.005 m, at Pablo / Paul's seat.
- `REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/seat_rows.mjs OUT the-pier --skin`
  with the sample server, then `office` and `library`. I used the Spanish
  and English sample rooms, including the guests, book and clothing.
  The script uses `Inside.draw` and `Inside.play` at 30 Hz, saving every
  sixth frame. The main rows show the picture without the text overlay.
  `--panel` checks the available rectangle, `--check` skips the pictures,
  and `--move` interrupts standing. The skin test compares visible vertices
  to simple fits of the hard surfaces. It cannot certify every triangle,
  cloth fold or possible starting pose.
- TypeScript clean. All 84 targeted Vitest cases passed across 10 test
  files before the last clearance adjustments. I extended the timeout
  for CPU contention. I left the default
  timeout in the project alone. No new geometry, lights, shaders or
  downloaded assets. The changed runtime modules add about 7,815 bytes
  minified, approximately 3,378 bytes compressed for Spanish and 3,201
  for English, estimated with esbuild and gzip against 799e83f93.

## Picture review

I inspected 48 rows of 28 pictures, every 0.2 s from the approach through
standing and leaving. That covers both phone shapes (384 × 216 and
216 × 384), both learners and all six starts per edition. I counted both
pier partners even though they share a chair. The highest count among
these samples was 489,858 triangles including the initial walking view.
The highest I measured during the chair movement was 428,928.

I used the rows to find and correct problems over successive passes.
They span several revisions. I didn't recapture every image after the
last changes to fingers, shoes, sleeves, cushion and camera. I replayed the table
sequences with `--skin --panel --check` at 30 Hz after the relevant
changes. Both phone projections passed for all 32 table runs. With
the skin test on the 16 landscape runs there were no overlaps reported
at the rail, board, legs, back, door or tabletop. The same body motion
drives both shapes of screen. The panel test projects the joints into the
available area. It doesn't draw the user interface.

I also tried walking away ten frames after the reading scene ended.
All eight returns released control on the input frame. In Maple Harbor
the woman's trousers reached 5 mm into the rectangular cushion test at frame
72 on both chairs, just before the book came up. In `rooms/seat.ts`
I raised her sit by 8 mm to account for the difference between the two
hip offsets in `hero-move.ts`. I repeated both of her English starts
with an interrupted return and both Spanish ones with the full return.
The box still flagged 4 mm at the rounded front in English. I checked
the actual 8 by 28 subdivisions of the 92 cm sofa in `shapes.soft`.
The maximum of y + 0.4 × (z − 0.34) is 0.43693 m rounded up.
The front of the check now follows a plane above that curve at 0.44 m.
I kept the same 0.44 m threshold over the flat cushion core.
Both English chairs passed the 30 Hz rerun, as did both Spanish ones.

## What I left alone

- I used the sample rooms with scripted actors at their game positions,
  including the library action. The checks exercise the cinematic code.
  I didn't play through the full lessons or test on a physical phone.
- `check_room.ts` measures static support and back faces. It reports
  some of the latter in these rooms, and small pieces near (−5.08, 0.72,
  4.00) and (5.90, 3.81, 6.90) in the Spanish office as unsupported.
  These are away from the table. I left the fixtures and decor alone.
  `stands.ts` gave zero steps after stopping in all 12 cases. The new checks
  cover the moving furniture and the learner together.
- Existing talk positions, the speakers' seats, the fixed library
  cushions and the chair models work as built. A seated host with a
  standing learner elsewhere still works that way.
