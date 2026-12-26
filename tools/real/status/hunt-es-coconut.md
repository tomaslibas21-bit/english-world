no new light

# Don Polo opens a coconut · Puerto Colibrí

## What was missing

At `44a57e0fd`, payment in `x16-cocos` cues each line in `Game.ts` and puts the props
in the game's scene. The cinematic view renders a separate world. It received the
keepsake but no show. The learner watched a man stand there through all three cuts.

Added one read-only entry to `TownView` in `real/cinematic.ts` and the answer inside
`startCinematic` in `Game.ts`. It reads the live phase, elapsed time, the seconds
set by `speechDuration` and both order choices. It returns null after stop.
No second clock or changes to the lesson. I used the actual host at the cart
(−13.9, −64.52). He comes from `town/people.ts`, so `town/extras.ts` skips him.
The same model sells corn elsewhere.

`town/cocos.ts` borrows that host's pose. `town/polo.ts` uses his own skeleton and
the grips from `folk/doing.ts`. He shows the machete, tosses (0.57 s flight,
0.398 m rise), catches, sets down and withdraws his free hand. The edge comes
down across the block at 13%, 40% and 86% of the reading, then rests beside
the fruit. The lid lands upside down, the straw goes in only on request and
he offers Pancho. `town/coco-props.ts` makes the worn steel, wood, green husk,
stem scar, flesh, water, chips, drops and straw. I took 0.17 m as small diameter
and used the keepsake's 1.14 multiplier for large. The loose block fits behind the tray.

## What the learner sees

* At 960×600 the wide panel covers the window, so the usual free rectangle was null
  and text hid the work. At 390×700 the dock left 120 px high after padding.
  `town/cocos.ts` fits face, hands, block and full toss above the transcript
  and clear of Picture. `real/ui/look.css` lowers the veil and borrows space from
  disabled controls only during the show. Retest gave 260 clear pixels high on
  that phone, 258 on desktop. The shot stays still through the offer.
* At 844×390 the side panel left just 149 px wide. The small fruit was about 22 px
  across. The same two files leave the panel 580 px where there is room and read
  the new edge on the first frame. Retest gave 244 px clear width. Turning the
  phone upright and back at the offer kept the hands and fruit in view.
* The folded turn kept “Justo. ¡Gracias!” while he cut and could lose Pancho's name.
  Measuring with the footer hidden also clipped half a row of translation.
  Scoped the preview in `real/ui/look.css` to the speaking line and expanded state.
  Checked the count, straw line and name with their translations. Show full text
  restored all parts in order. The usual layout returns for answers.
* The first picture on both screens had empty gripping hands. `shaders/warm.ts`
  zeroes layer masks until the set is ready. In `cinematic.ts`, `town/cocos.ts`
  and `town/coco-props.ts` prepare it out of sight during the order and wait for
  the masks before switching pose or lens. Checked cold and warm starts. Zero
  pieces drew while ordering, then 14 without straw or 18 with it in the first
  working picture. Stop hides the set and restores the seller. Exit disposes it.
* The camera spent much of the two-second keepsake close-up turning to the learner.
  Six phone pictures showed the cart, a boat and sunbeds. Even a second in, half
  the large coconut was outside the right edge. Cutting sooner still flashed the cart
  rail or pavement for one frame. `cinematic.ts` now holds the last shot until
  `gifts.ts` reports a drawable piece, then cuts to the hand. On both screen shapes, position,
  rotation, field of view and offset matched through the wait. The next frame
  showed the ordered coconut in hand with 1.8 s of the two seconds left.
* The next task's expanded card covered the straw in the 390×640 close-up.
  Its bottom reached y=304, below the tip at y=248. In `cinematic.ts` I shifted
  the shot right by 18% only when the panel reaches into the straw's space on
  an upright phone. Tested this offset in the live game at 320×568, 360×640
  and 390×640. At 428×926 the card ended higher and the shot stayed centred.

## Hands and steel

* The raised tip appeared to touch his chin. In `town/polo.ts` I stood it more
  upright and moved the wrist across later. That cleared the toss. Four out of
  80 samples 10 ms apart around the third cut still put the tip over his chin.
  The wrist now draws 4 cm farther out at mid-stroke. Projecting 8,728 head
  vertices against the blade every 5 ms gave no overlap and at least 4.4 px clearance
  on both sizes of fruit at 390×640.
  The new check on the way down and back failed before and passes now.
* A sweep of 1,096 weighted hand vertices from the finer mesh showed the usual
  glass grip leaving the thumb 18–22 mm off the round husk. Withdrawing straight
  from the straw took the little finger 19 mm into the large fruit. I curled
  the thumb for each size, lowered the cupped hand 5 mm, moved the lid landing spot
  and lifted returning fingers over both. At 25 ms intervals the little finger
  now clears the husk by 13 mm on large and 22 mm on small, the thumb comes within
  4 mm in the offer, and fingers clear the straw holder by 7 mm.

## What I left alone

The first few frames on a cold page can show a stippled face when I skip all but
one draw before payment. It clears as the finer figure appears (`folk.ts`, 0.22 s
blend) and was absent on repeat. With the same skipped draws on a sideways phone,
the folded caption settled on the next frame. Left the shared townspeople and the few mm of
contact at the grips alone. The cart, first-round price sign, keepsake model,
conversation and reward rules are unchanged.

## What I checked

I read both shapes as portrait phone and landscape computer. Played the lesson
through exact payment and the last answer in Spanish cinematic mode at the cart.
Used a scratch copy of `tools/real/steps.mjs` for slow startup, viewport changes and
four 50 ms steps per 0.2 s picture. Held caption pauses and stepped the game's
elapsed value for stills. Recordings were unavailable, so I checked against the
game's cue times. During integration I loaded revised poses, framing and styles
into running pages between runs.

| Screen | Small plain | Small with straw | Large plain | Large with straw |
| --- | --- | --- | --- | --- |
| Phone 390×700 | finished | finished | finished | finished |
| Computer 960×600 | finished | finished | finished | finished |

All eight logged the expected phases through done, no drawing error and no fallback.
Checked rows 0.2 s apart for cupping, flight, catch, cuts, lid, straw and offer.
Repeated large with straw from a fresh page at 390×640. The count was 4.77 s
with contacts at 0.62, 1.91 and 4.10 s. Also tried the woman learner 65 cm to one
side. On fresh pages I rechecked the desktop handoff with a large plain order
and the whole show with a large straw order on a phone turned from 844×390 to
390×640. Checked the last camera offset on that running page.

Closing before payment removed the hidden group and gave no coconut. Closing during
the toss also restored the layout and seller. The paid order went to the learner
as specified in `Game.ts`. A late speech callback left the show off.

* `npx tsx tools/real/check_cocos.ts` checked all four orders at 60 Hz with five
  durations from 0.9 to 4.77 s. All 18,828 poses reached their targets. The
  nearest finger joint was 22 mm from the steel, the free hand 92 mm clear
  at impact. Also checks point direction, flight, cut heights and counts,
  lid and insertion from above.
* At 50 Hz projected extents for large were −0.394 to 0.410 across,
  −0.368 to 0.421 up (offset divided by depth),
  inside ±0.515 and ±0.465. Props peaked at 1,386 triangles with straw and
  1,210 without. Highest observed town draws were 424,723 on phone and
  1,522,360 on computer.
* The seven runtime files minified separately with esbuild and compressed together
  with gzip -9 grew by 5,124 bytes against `origin/realistic-sample` (13,761 before
  compression). No new assets, lights or shaders.
* `npx tsc --noEmit -p .` passed. Seven tests first exceeded five seconds under load.
  All 17 passed twice with `npx vitest run --project es tests/es/cocos.test.ts --testTimeout=120000 --hookTimeout=120000`.
