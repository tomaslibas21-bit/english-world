no new light

# Don Polo opens a coconut · Puerto Colibrí

## The missing show

At `44a57e0fd`, paying in `x16-cocos` cues each line and puts the props in the game's
scene (`Game.ts`, `cocos-show`). The cinematic view renders a separate world. It received
the keepsake but no show. The learner watched a man stand there through all three cuts.

Added one read-only entry to `TownView` in `real/cinematic.ts` and the answer in
`Game.ts` inside startCinematic. It reads phase, elapsed, the duration set by
`speechDuration` and the two choices. It returns null after stop. No second clock.
I used the conversation host at the cart (−13.9, −64.52). He comes from
`town/people.ts`, so `town/extras.ts` skips him. The same model sells corn elsewhere.

`town/cocos.ts` borrows that host's pose. `town/polo.ts` uses his own skeleton and
the grips from `folk/doing.ts`. He shows the machete, tosses (0.57 s in the air,
0.398 m rise), catches, sets down and withdraws his free hand. The edge comes down
across the block at 13%, 40% and 86% of the reading, then rests beside the fruit.
The lid lands upside down, the straw goes in only on request and he offers Pancho.
`town/coco-props.ts` makes the worn steel, wood, uneven green husk, stem scar,
flesh, water, chips, drops and straw. I took 0.17 m as small diameter and used
the keepsake's 1.14 multiplier for large. The loose block fits behind the tray.

## What the learner sees

* At 960×600 the wide panel covers the window, so the usual free rectangle was null
  and the text hid the work. At 390×700 the dock left 120 px high after padding.
  `town/cocos.ts` fits face, hands, block and the full toss above the transcript
  and clear of Picture. `real/ui/look.css` lowers the veil and borrows space from
  disabled controls only during the show. Retest gave 260 clear pixels high on
  that phone, 258 on desktop. The shot stays still through the offer.
* The folded turn kept “Justo. ¡Gracias!” while he cut and could lose Pancho's name.
  Measuring with the footer hidden also clipped half a row of translation.
  Scoped the preview in `real/ui/look.css` to the speaking line and expanded state.
  Checked the count, straw line and name with their translations. Show full text
  restored all parts of the turn in order. The usual layout returns for answers.
* The first picture had empty gripping hands on both screens. `shaders/warm.ts`
  zeroes the layer masks until the set is ready. In `cinematic.ts`, `town/cocos.ts`
  and `town/coco-props.ts` prepare it out of sight during the order and wait for
  the masks before switching pose or lens. Checked cold and warm starts. Zero
  pieces drew while ordering, then 14 without straw or 18 with it in the first
  working picture. Stop hides the set and restores the seller. Exit disposes it.
* The camera spent most of the two-second keepsake close-up turning to the learner.
  Six phone pictures showed the cart, a boat and sunbeds. Even a second in, half
  the large coconut was outside the right edge. `cinematic.ts` ends the blend once
  `gifts.ts` reports a drawable piece. The existing grip, order and two seconds
  are unchanged. Retested both sizes, whole fruit in hand with 1.8 s to go.

## Hands and steel

The first pictures put the raised tip against his chin in projection. In `town/polo.ts`
I stood it more upright to his right and moved the wrist across later. Face and point
are separate on both screens, even at the top of the toss. The blade stays crosswise.

A separate sweep of 1,096 weighted hand vertices from the finer mesh showed the
usual glass grip leaving the thumb 18–22 mm off the round husk. Withdrawing
straight from the straw took the little finger 19 mm into the large fruit. I curled
the thumb for each size, lowered the cupped hand 5 mm, moved the lid landing spot
and lifted the returning fingers over both. At 25 ms intervals the little finger
now clears the husk by 13 mm on large and 22 mm on small, the thumb comes within
4 mm in the offer, and fingers clear the straw holder by 7 mm.

`npx tsx tools/real/check_cocos.ts` runs the packed st_polo joints at 60 Hz with all
four orders and five durations from 0.9 to 4.77 s. All 18,828 poses reached their
targets. Including the steel behind the guard and the bevel, the nearest finger
joint was 22 mm clear and the free hand stayed 92 mm clear at impact. Also checks
point direction, flight, cut heights and counts, lid and insertion from above.

## Verification

I read both shapes as portrait phone and landscape computer. Played the lesson
through exact payment and the last answer with `steps.mjs` in the Spanish cinematic
game at the cart. Used a scratch copy for slow startup and four 50 ms steps per
0.2 s picture. Held caption pauses and stepped the game's elapsed value for stills.
No recordings here, so I checked against the game's cue times. During integration
I loaded revised poses, framing and styles into the running pages between runs.

| Screen | Small plain | Small with straw | Large plain | Large with straw |
| --- | --- | --- | --- | --- |
| Phone 390×700 | finished | finished | finished | finished |
| Computer 960×600 | finished | finished | finished | finished |

All eight logged the expected phases through done, no drawing error and no fallback.
Checked rows 0.2 s apart for cupping, flight, catch, cuts, lid, straw and offer.
Repeated large with straw from a fresh page at 390×640. The count was 4.77 s,
with contacts at 0.62, 1.91 and 4.10 s. The tools disappeared for the pulp question
and the right keepsake appeared in hand.

* At 50 Hz the projected extents of the large order were −0.394 to 0.410 across,
  −0.368 to 0.421 up (offset divided by depth), inside ±0.515 and ±0.465.
  Props peaked at 1,386 triangles with straw and 1,210 without. Highest observed
  town draws during testing were 424,723 on phone and 1,522,360 on computer.
* The seven runtime files minified separately with esbuild and compressed together
  with gzip -9 grew by 5,124 bytes against `origin/realistic-sample` (13,761 before
  compression). No new assets, lights or shaders.
* `npx tsc --noEmit -p .` passed. Seven tests first exceeded five seconds under load.
  All 17 passed twice with `npx vitest run --project es tests/es/cocos.test.ts --testTimeout=120000 --hookTimeout=120000`.

## Leaving the cart

On a fresh 390×640 phone I closed once while ordering and once during the toss.
Both removed the prop group and the show layout. Before payment there was no
keepsake. After payment the game awarded the chosen coconut, as specified by
`Game.ts` even on an early exit. A late speech callback left the show off.

Both the normal and early paid exits still flashed the cart rail or pavement
in the one frame before the close-up became drawable. In `cinematic.ts` hold
the previous camera unchanged through that wait. Then cut straight to the hand.

## Between the cuts

Checking each stroke more closely, the tip passed across the chin in projection
four times in 80 samples 10 ms apart around the third cut. In `town/polo.ts` the
wrist now draws 4 cm farther out at mid-stroke. Projecting 8,728 head vertices
against the outline every 5 ms gave no overlap and 4.4 px minimum clearance
at 390×640. The new guard in `check_cocos.ts` failed before and passes now.
Reach and hand clearances stayed the same.

## A phone held sideways

Also tried the woman learner 65 cm to one side of the centre line, turning from
844×390 to 428×926 and back during the offer. The whole action fitted, but the
side panel left just 149 px wide and the small coconut was about 22 px across.
In `real/ui/look.css` leave the side panel 580 px where there is room, instead
of taking four fifths of the screen. `town/cocos.ts` reads the new edge for the
first frame before the observer catches up. At 844×390 the show now gets 244 px
clear width. Checked the toss, count, straw, offer and translations at this width.
The original panel returns for the final question.

The next task's expanded card covered the top of the straw in the 390×640
close-up. Its bottom edge reached y=304, below the tip at y=248. In `cinematic.ts`
I shifted this shot right by 18% only when the card reaches into the straw's
space on an upright screen. Tested the offset in the live game at 320×568,
360×640 and 390×640. At 428×926 the card finished well above the straw and the
centred shot stayed in place. The full type check passed again.
