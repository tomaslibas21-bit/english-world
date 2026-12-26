New light needed for Maple Harbor east (airport forecourt and taxi rank, both tiers, brightness and colour).

# Maple Harbor · eyes-en-1

I followed the 50-minute assignment over the general round time. I treated x 100–175 and z −30–5 as the exterior, including the fare board at z 4.92, the fuel mast at z 2.2 and the shallow display lobby seen through the glass. The separate playable airport room and adjoining lots are outside this pass. Base `edb71bce7` from `origin/realistic-sample`. Art paths below start at `src/editions/en/game/real/`.

## Repairs

**1. Arrivals and Departures.** On the road approach, the shade covered the middle of Arrivals. On the taxi side a shade and a column left only De visible. The glass started at y 3.222 m, 3.2 m in front of the signs at y 4.131 m. The shades alone cut across both words.

In `maple/s3-terminal.ts` I shortened all five pendants, hung them on the high side of the roof and centred the two boards over the two halves of the entrance. The lowest glass is now at y 4.402 m, 34 mm above the board frames and 77 mm above the lettering panels. The door, posts and roof stay put. From the front, the middle bar of the sliding doors also cut the word Baggage in half. In `maple/s8-lobby.ts` I lined up the space between Baggage and Claim with that bar.

Run `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/airport.ts`. This checks the lamps, posts and beam. For x 119 through 131 at z −8 and −3.85 and heights 1.65 and 2.2, it samples a 9 × 3 grid across each word at each step. Blocked rays fell from **157 to 0** for Arrivals and **244 to 0** for Departures out of 1,404 each.

A1 and A3 show both boards on computer and phone. A5 shows the gap between the words behind the glass. The old 35° A2 close-up points at the now empty bay, cropping the relocated word. At exactly the same spot and aim with a 55° field (A10) both words fit without overlap. Turning the 35° camera towards (134, 4.13, −6.9) from this spot (A15) also puts both names fully in frame. From an angle, the glass door bars can still cross the more distant Baggage Claim sign. The adjustment there is for the straight approach.

I also projected the old and new sign corners through `Follow.update` for a 1.65 m walker going straight up z −8 at 1.5 m/s, x 120–133 in 5 cm steps. In portrait (390 × 844), the complete Departures panel never entered the original frame. Now both fit together through x 130.15 (204 of 261 samples). In 16:9 the last point with both in frame moved from x 128.20 to 130.15. This checks framing separately from obstruction. At the threshold the signs are overhead.

**2. Roadside fuel prices.** Both sides of the mast at (104.2, 2.2) quoted $4.29 for premium and $3.99 for diesel, ten cents more per gallon than the scripted prices in `src/content/situations/s71b-gas.ts` (301–303) and the counter display in `maple/r-gas-station.ts` (203). In `maple/s3-gas.ts` I changed those two prices only. I ran `prices(k)` and compared the two resulting sets of labels with the lesson and the indoor board. Both now show $3.49 regular, $4.19 premium, $3.89 diesel. R5 and the reverse view from (101.85, 1.65, 0.3) confirm both changed rows. Plus is unquoted in the lesson and unchanged.

**3. Luggage trolleys.** In A8 and A9 a deck emerged from the hydrangea. The six rigid decks were 86 cm long and spaced just 27 cm apart at exactly the same height. A player walking past could see edges cutting across the trays. I counted 128 trolley vertices inside the tub's maximum radius below its rim, up to 19.7 cm in. The front wheel also stopped 3 cm below the tray.

In `town/east.ts` I parked two carts separately in the gap between the same tubs. Each has forks supporting the wheels, bars connecting the grip to the deck and a small hand luggage rack. The decks now have 29.8 cm between them. The closest low vertices are 21 cm outside both tub envelopes, with the wheels down at pavement height (0.152 m). The carts went from 1,848 to 1,212 triangles together. A8 and A9 show clear bricks between the rack and tub on both tiers.

**4. Taxi rank.** The street lamp at (124, −0.4) crossed the T from beside the driver and the i from across the lane. In `town/plan.ts` I put the lamp at (125.95, 0.13) so its iron shaft holds the north edge of the sign, as in the taxi reference. In `street.ts` I removed the redundant thin post there. The board and driver stay put.

The same `airport.ts` check now casts 101 rays across the middle of the painted face against the shelter, sign supports and street lamp. T3 went from 17 cuts to 0, T8 from 11 to 0, (121.9, 1.65, −1.2) from 9 to 0. T1 from the exit stayed clear. Putting just the old lamp position back in memory reproduced all three failures. The stand and lamp use 112 fewer triangles. The pavement check found no object or path conflicts.

**5. ATM by the door.** At less than a metre in A6, the machine was a plain blue box with a blank face and a black bar. In `town/east.ts` I kept the housing and added the Harbor Bank welcome from `rooms/bank.ts`, a keypad, a card reader and the cash slot. This is still scenery. The reader shows no instruction to interact.

With the new face the sign sheet still packs at 112.72 pixels per metre on phone and 234.83 on computer (386 to 387 town signs). From twelve nearby positions the casing blocked 0 of 540 sample rays to the display and 0 of 540 to the ATM label. The A6 repeats show the keypad and both slots. Letter edges are softer on the phone tier at this distance.

**6. Welcome sign at the bend.** At R6, players looking towards the airport saw “elcome to Maple Harbo” between two trunks. The phone close-up at (117.4, 1.65, −17.35) lost the edge of the W. In `town/props.ts` I kept the original words, put Welcome on the first line and “to Maple Harbor, Maine” beneath it. The measured type widths in the test font changed from about 4.03 m on the longest line to 3.33 m. The posts, trees and reverse face stayed in place. The phone and computer repeats from R6 show both lines between the trunks. The second line is small from that distance. At (117.4, 1.65, −17.35) both have a clear margin. A step to the side at (118.8, 1.65, −17.35) still shows every letter. From (131, 1.65, −24) on the far side, the whole airport direction is visible.

### Ground and access

I regenerated only English `town/ways.json` with `tools/real/maple/paths.ts`. I took "ways stay where they are" to mean keeping all routes and entrances while updating the collision data for the corrected shapes. The map passed its read-back and `--check`, from 1,056,698 triangles to 1,056,014 (684 fewer). The file grew 42 bytes. Comparing decoded cells with the base gave 104 changes around the carts, 14 at the ATM and 61 at the rank. None elsewhere.

I sampled `Ways.floor` and `Ways.room` in both directions every 5 cm along nine segments. The straight approach from x 100.1 to 133.5 at z −8 kept at least 50 cm clearance from the centre. The forecourt at x 131.6 from z −17 to 1.1 kept 46 cm. From the entrance via (129.1, −1.35) to the rank, the lane beside the driver, the fare board, the ATM and both carts stayed open. The closest point was 36 cm from the ATM, above the 26 cm minimum. Largest step 13 cm. All nine minima matched the base. I also ran those nine segments with the game’s `Walk` and `Follow` on `townGround()` with no moving obstacles. In both directions at 12, 30 and 60 steps per second, walking and running, all 108 runs ended within 22 cm of the target (14,687 steps). The direct diagonal past the canopy post and the line through the seating were tight before and remain so.

`EDITION=en node tools/real/check_pavements.mjs` checked 1,241 objects and 64 routes with and without cars, both tiers, with no conflicts. `tools/real/maple/doors.ts` passed its listed entrances. It does not include this terminal, so the approach checks above cover the airport itself.

## Before and after

I used the English sample with `REAL_EDITION=en VITE_EDITION=en`, the `town_at.mjs` cameras and extra close-ups. The 25 matched camera positions below use the same eye, aim and vertical field of view on both passes. Scores out of ten reflect both rendering tiers together, with the weaker reading deciding borderline marks. A is the terminal, T the taxi stand and R the road. Computer captures were 1056 × 594 with film, phone captures 768 × 432 with thrift. These are software-rendered Chromium views. I used the same `S.shot` calls for the paired views, with shorter warm-up on the second pass. I checked the changed entrance and welcome lettering again in close-ups.

I marked 12 of 25 views below 7.5 on the first pass and none on the second. The lowest entrance score rose from 3.5 to 7.5, the lowest taxi rank score from 5.9 to 7.6 and the lowest road score from 5.3 to 7.8.

The live English game in headless Chromium at 844 × 390, phone controls on, showed both complete names above the player at (126.3, −8). The quest diamond sat between the lamps above the lettering. I used the saved learner from `through.mjs` with the steps from `play_at.mjs` after the title-screen helper timed out. The road was visible from behind the player facing town at (125, −7.7). The sample uses the parked pair from `TAXIS` in `stage.ts`. The game supplies its own vehicles via `drive/fleet.ts`, so I treated parked-car placement in the sample separately. At (122.6, −1.4) Vinnie's talk button was visible. Starting the conversation through the game helper opened the introduction to `s66-taxi`.

| View | Eye → aim, field of view | Before | After | What stands out |
|---|---|---:|---:|---|
| A1 | 123, 1.65, -8 → 134, 4.13, -8, 35° | 3.5 | 8.8 | Only the ends of Arrivals show around the shade. Both words are clear below the brass lamps. |
| A2 | 123, 1.65, -3.85 → 134, 4.13, -0.95, 35° | 3.5 | 7.5 | The right shade and column leave only De on the taxi approach. No obstruction. The old crop catches just the end of the word. See A10. |
| A3 | 122.2, 2.1, -7.2 → 134, 3.8, -6.8, 50° | 6.1 | 8.6 | A stem cuts Arrivals even at shoulder height. Both words line up above the entrance. |
| A4 | 128.1, 1.65, -6.8 → 134, 2.6, -7.8, 58° | 7.7 | 8.4 | Readable at the kerb, but the ATM looks like an empty box. Both words and the ATM now read in one glance. |
| A5 | 131.8, 1.65, -8 → 134, 1.9, -8, 68° | 7.4 | 8.1 | The door seam cuts the middle of Baggage at eye height. The seam is between words. |
| A6 | 132.2, 1.65, -5.45 → 133.42, 1.28, -5.55, 61° | 5.4 | 7.9 | Completely blank ATM screen and a solid black ledge. The bank screen and keypad read clearly, though the small letters are soft on phone. |
| A7 | 131.7, 1.65, -3.75 → 133.25, 0.78, -3.12, 62° | 7.7 | 7.7 | Convincing bench, plain cases without much detail. Unchanged. |
| A8 | 132.25, 1.65, -12.1 → 133.28, 0.88, -13.8, 61° | 4.8 | 8.1 | Tray edges flash through each other. A flower tub occupies the front cart. Clear bricks separate cart and barrel. |
| A9 | 131, 1.65, -17.8 → 133.3, 1.95, -8, 60° | 5.5 | 8.0 | A shelf sticks out past the hydrangea with the cart hidden inside it. The rack ends before the planter. Old shadow still visible. |
| T1 | 132.2, 1.65, -7.5 → 125.95, 1.65, 1.3, 55° | 8.1 | 8.3 | Clear way out from the terminal to the yellow cab. Sign clear from the door. |
| T2 | 129.25, 1.65, -2.35 → 127.2, 1.5, 2.16, 60° | 7.6 | 7.9 | Taxi is just legible past the column. Two plastic chairs are very plain. No extra pole in front of the word. |
| T3 | 122.35, 1.65, -1.3 → 126.1, 1.75, 1.4, 55° | 5.9 | 8.6 | A street lamp covers the T beside the driver. The lamp borders the word, clear of the T. |
| T4 | 125.1, 1.65, 3.99 → 127.1, 1.65, 4.95, 56° | 8.2 | 8.2 | Four prices readable from near the post. Unchanged. |
| T5 | 124.1, 1.65, 1.53 → 126.4, 1.38, 1.95, 60° | 7.6 | 7.6 | The far end of the shelter cuts the board at an angle. Still oblique. Clear a step to the right. |
| T6 | 129, 1.65, 1.13 → 128, 0.85, 2.8, 60° | 7.6 | 7.6 | Case sits on its wheels. Back of the bench looks thin. Unchanged. |
| T7 | 124.3, 1.65, 0.42 → 120, 1.1, -1.5, 56° | 8.3 | 8.3 | Marked cabs sit in their bays and leave the footway clear. Unchanged. |
| T8 | 116.5, 2.2, -7.4 → 125, 1.7, -1, 42° | 6.7 | 8.5 | From across the lane the standard hides the i of Taxi. The whole name shows above the cab. |
| R1 | 130.8, 1.65, -8 → 116, 1.28, -8, 61° | 8.3 | 8.3 | The paving changes cleanly to asphalt in front of the cab bay. Unchanged. |
| R2 | 125.1, 1.65, -4.55 → 120, 0.26, -3.4, 55° | 8.1 | 8.1 | Behind the cab, visible tail lights and tyre shade, clear kerb. Unchanged. |
| R3 | 122.9, 1.65, -12.75 → 115, 1.6, -14.2, 60° | 8.0 | 8.0 | Tree and fern sit in a soil well at the bend. Unchanged. |
| R4 | 117.4, 1.65, -7 → 108, 1.45, -7, 55° | 6.5 | 8.1 | Price board on the left contradicts the lesson. Correct prices on the route into town. |
| R5 | 112, 1.65, -3.63 → 105, 1.55, -0.25, 53° | 5.3 | 8.4 | Close to the mast, two prices each 10 cents too high. Both changed rows legible. |
| R6 | 105.5, 1.65, -13.65 → 113, 1.5, -13.6, 59° | 6.6 | 7.9 | Maple trunks cut the welcome board. Both lines fit the gap from the road. |
| R7 | 100.1, 1.65, -3.9 → 128, 2.25, -8, 45° | 7.6 | 7.8 | Taxi bay paint reads clearly. Tree hides the end of the high airport name. Names under the canopy now clear of lamps. |
| R8 | 101.75, 1.65, -11 → 85, 1.8, -8, 54° | 8.1 | 8.1 | Unbroken kerb and a clear view into town past the rental shop. Unchanged. |

## Checks

At the 25 paired positions, the highest phone count went from 454,126 to 453,558 triangles (R2) and the computer peak went from 1,078,492 to 1,088,871 (T7). All sampled frames stayed below the limits of 515,000 and 1,600,000. Traffic, walkers and the warm-up before the shot varied between runs.

To compare just the changed models, I built the carts, ATM and Taxi supports at the base and at the tip with `Kit.build` using the east settings in `town/shapes.ts`. I summed the first index range of each square divided by three. Close up, these meshes went from 2,128 triangles on each tier to 1,348 on phone and 1,444 on computer. This excludes the separate lettering, which gained one ATM display.

No shaders, resolution settings, external files or textures changed. The eight changed runtime files grew by 1,516 bytes combined, 666 bytes when compressed separately with gzip. These are source and map deltas. The TypeScript check `npx tsc --noEmit -p .` produced no output.

## Findings left for handover

- The old baked shadow still darkens the empty bricks where the six carts stood. Bake brightness and colour for east on phone and computer after merging fixed shapes. Regenerate the English map once more if other branches also change shapes.
- On the 844 × 390 game screen at (129.5, −8) the skater event (`r_skater`) opened over both boards. At (122.6, −1.4) it also touched the top of Taxi. The airport entry and talk buttons remained visible. This dismissible card belongs to the shared HUD (`src/ui/street/StreetCard.tsx`), outside the forecourt art. I left it alone.
- The shelter post cuts the fare board when seen from a sharp angle at T5. At T4 all four rows are clear. I kept the shelter, bench and chairs in place. The chair backs and cases are simple up close.
- Looking at the welcome sign from directly behind a trunk at (121.3, −15.65) still hides part of it. I kept the trees in place since the main road view and the close approach are clear.
- At R7 leaves cover part of the high terminal name. At (100.1, 1.65, 0.3) a string-light support crosses the price mast. Both are momentary and a step away gives a clear view. Moving the trees or neighbouring lights would affect more than this approach.
- The map tool lists two unreachable surfaces behind the doors at x 135.3 and 136.2. These belong to the display lobby. The decoded walking data there is identical to the base.

## What checked out

The four Harbor Cab fares match `src/content/situations/s66-taxi.ts` for Harborview ($24.50), Union Station ($18.50), Museum ($21.75) and Town Square ($20.50). The sample’s two cabs sit within the bay, the bench and cases rest on the pavement, the road joins cleanly to the apron and the tree wells at the bend leave the kerb clear. The reverse of the welcome sign directs traffic to the airport. No people, seats, doors, lessons or recordings changed.
