no new light

# Don Polo opens a coconut · Puerto Colibrí

At `44a57e0fd`, paying in `x16-cocos` cues each line and puts the props in the game's scene
(`Game.ts`, `cocos-show`). The cinematic camera renders a separate world. It receives the
keepsake but no show. The standing st_polo at the cart comes from
`town/people.ts` (-13.9, -64.52). `town/extras.ts` skips him because he is already there.
The learner hears about a machete, a toss and three cuts without seeing them.

Added one read-only entry to `TownView` in `real/cinematic.ts` and the matching answer in
`Game.ts`. It reads the live phase, elapsed time, duration set by `speechDuration` and both
choices. It returns null after stop, including an early exit. No second clock or change to
the conversation. The first round's price sign and the existing keepsake stay as they are.

I read “both shapes” as portrait phone and landscape computer, each with both sizes and
both straw choices. The show should use loose props, leaving the cart and its baked light intact.

The same model also sells corn across town. I used the actual conversation host by the
cart, so there is no duplicate figure or change to the corn seller.

## Motion and contact

`town/polo.ts` uses the seller's own skeleton and the same measured grips as `folk/doing.ts`.
He cups the coconut for a 0.57 s flight (0.398 m rise), catches it and pulls that hand away.
The edge comes down across the block at 13%, 40% and 86% of the game's reading, then rests
beside the fruit. The other hand takes the straw only on request and offers Pancho.
I took 0.17 m as the small diameter and used the keepsake's 1.14 multiplier for large.

`npx tsx tools/real/check_cocos.ts` tests the packed st_polo joints at 60 Hz with both
choices of size and straw and four speech durations (0.9 to 4.1 s). First sweep of
12,906 poses reached every target, with 34 mm or more from finger joints to steel.
A separate spot check of 1,096 hand vertices in the finer mesh put the nearest part of the
other hand 102 mm from the cutting blade at impact. It also showed up to 5 mm of overlap
on the underside of the large coconut at release, so I lowered the cupped hand 5 mm.

## What the camera shows

`town/coco-props.ts` builds the worn blade, wooden block, uneven green husk, stem scar,
flesh, water, chips, drops and the optional pink straw. The block stands in the gap behind
the full tray. `town/cocos.ts` borrows the host's pose and returns it when the cue stops.
`cinematic.ts` fits the view under the awning to the conversation's free area.

I projected the props and finger joints from the lens over the five phases at 50 Hz.
With the large order, horizontal extents were −0.345 to 0.410, vertical −0.368 to
0.421 (offset divided by depth), inside the camera's minimum ±0.515 and ±0.465.
The visible props peaked at 1,386 triangles with the straw and 1,210 without.
Disposing after each of the four orders removed the prop group and the pose override.
The five runtime files together, minified separately with esbuild and compressed together
with gzip -9, grew by 4,410 bytes against `origin/realistic-sample`. No new assets or shaders.

## Checks during integration

TypeScript was clean with `npx tsc --noEmit -p .` and with the incremental build of the
integrated show. The joint sweep also checks the free flight parabola, attached lid,
landing on the block, cut heights and counts, upturned lid and insertion from above.
It still passes all 12,906 poses. Seven of the existing 17 coconut tests exceeded
Vitest's five-second limit while the game loaded on two software renderers. I am
repeating those with a longer timeout.

The finer hand mesh revealed two things a joint check missed. The usual glass grip
leaves the thumb 18–22 mm off the round husk. Lowering the straw from a straight grip
then moving straight back takes the little finger about 19 mm into the large fruit.
I checked the same movements on the small order and the path over the fallen lid.

In `town/polo.ts` I brought his thumb in separately for each size, seated the straw
inside the holder, moved the landing place of the lid along the board and lifted
the returning hand over the open fruit and lid. Sampling the weighted hand vertices
every 25 ms against the profile of the husk gives 13 mm clearance for the returning
little finger on large, 22 mm on small, and a thumb within 4 mm of the husk in the offer.
Nearest finger to the holder is 7 mm clear. A few mm of contact remain where fingers
grip the straw and the soft underside of the fruit. The joint sweep still passes.

All 17 existing tests passed with `npx vitest run --project es tests/es/cocos.test.ts
--testTimeout=120000 --hookTimeout=120000`. No test files or timeouts in the game changed.

## Reading and watching

I tried the purchase in the game with steps.mjs. At 960×600 the wide panel covers the
whole window, so the ordinary free rectangle was null and the coconut was behind the text.
The usual wide shot also lets the words cover the speaker's chest. At 390×700 the dock
left just 120 px of clear height after padding, less where the Picture button stands.

In `town/cocos.ts` I fit the whole action between the top controls and the transcript,
and pick the space beside the Picture button by how much of the shot it can fit.
`ui/look.css` moves the veil down and on a phone reclaims space from the disabled
speaking controls only while he performs. Typing, choosing an answer and every other
conversation keep their own layout. The trigger comes off with the props on exit.

Retest with the same screens and both sizes shows the work against the apron and block,
above the words (y=314 on desktop), with 260 clear pixels high on the phone. The picture
stays in place through the throw, cuts and offer. The projected bounds check and incremental
type check pass again. I am checking the first frame and the view of the handoff separately.

In the first pictures the waiting machete appeared to touch the seller's chin even
though it was well in front of him. `town/polo.ts` holds it more upright to his right
and moves the wrist across later in the stroke. Point and face are now separate on both
screens, including at the peak of the toss. Added a clearance check for the raised point
to `check_cocos.ts`. All 12,906 poses still reach their targets.

At 960×600 the grouped turn still read “Justo. ¡Gracias!” while he cut and offered
the coconut. The current line was below the preview cut. On the phone the preview
sometimes kept only the last sentence (“¡Ya puede tomar!”), losing Pancho's name.
`ui/look.css` now puts the line being spoken first in the folded preview. Checked the
count at impact, the straw line and the name. Pressing Show full text restored all five
parts of the turn in their original order. No lesson text or controls changed.

On both screens the first picture of the show had gripping hands with nothing in
them. The meshes projected inside the shot but the renderer drew zero of them.
`shaders/warm.ts` sets the layer masks of newly attached objects to zero until the
whole set is ready. The second picture then showed all the tools.

In `cinematic.ts`, `town/cocos.ts` and `town/coco-props.ts` prepare them out of sight
when the conversation starts. Wait for the masks before changing hands or lens.
Show only the ordered pieces and hide everything as soon as the cue stops. Release
the set on leaving, including leaving before paying. Tested a cold set and a warm
one in the game. With a small order and no straw, zero pieces drew while ordering
and 14 drew in the very first working picture, including blade and husk. A separate
check of the four orders covered the unready case, normal stop and disposal. The
new leftmost extent is −0.360, still inside −0.515. TypeScript was clean.

One more phone run exposed clipped descenders and half a row of translation in
the folded preview. The row measurement temporarily hides the footer, which was
also the selector for the layout change. `ui/look.css` now keys it on the panel's
expanded state instead. Retested the same toss and count with complete translations.

## Handoff

The existing keepsake matches the order. The conversation camera could lose most
of its two seconds by blending to the reverse angle. The first six frames on a
phone showed a cart rail, a boat, then sunbeds. Even a second in, half the large
coconut was outside the right edge. Immediately cutting to the hand exposed the
same first-frame material delay as the seller's props.

In `cinematic.ts` I end the blend for the coconut close-up once `gifts.ts` reports
a drawable piece. The existing grip, order and two seconds are unchanged. Tested
the cut in the game with a small coconut without a straw and a large one with it.
Both showed the whole fruit in hand with 1.8 s of the close-up still to go.
The integrated type check is clean.
