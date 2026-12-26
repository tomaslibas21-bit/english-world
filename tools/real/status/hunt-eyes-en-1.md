New light needed for Maple Harbor east (airport forecourt and taxi rank, both tiers, brightness and colour).

# Maple Harbor · eyes-en-1

I used the 50 minutes in the assignment over the general round time. The limits x 100–175, z −30–5 apply to the exterior, including the fare board at z 4.92. I included the decorative lobby seen through the front glass. I left the separate playable airport room and adjoining lots to their own passes. Base `edb71bce7` from `origin/realistic-sample`. The English sample uses `REAL_EDITION=en` as well as `VITE_EDITION=en`. Paths for town art below start at `src/editions/en/game/real/`.

## Repairs

**Airport directions.** Coming up the road the glass left just the ends of Arrivals visible. To the right, a post and shade together left only De. The signs were at y 4.131 m. The low glass started at 3.222 m, 3.2 m in front of them. I checked the lamps alone from the road, from the taxi side and from straight ahead. They intercepted 157 of 1,404 rays for Arrivals and 139 of 2,106 for Departures. Arrivals is already straight ahead from the road.

In `maple/s3-terminal.ts` I shortened all five pendants and hung them on the high side of the roof. Their glass now starts at 4.402 m, 77 mm above the lettering panels. Both boards sit over the sliding entrance, one on each half, clear of the posts on the two walks. The door, posts and roof stay put. In the lobby visible through that glass, the centre bar bisected Baggage. I lined up the word space with the bar in `maple/s8-lobby.ts`.

Repeat with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/airport.ts`. This check includes the posts and beam. From x 119 through 131 at z −8 and −3.85, heights 1.65 and 2.2, it casts a 9 × 3 grid per word at each step. Arrivals went from 157 blocked to 0 out of 1,404, Departures from 244 to 0 out of 1,404. Type check clean.

Phone and computer repeats show both words from A1 and A3. At A2 the narrow 35° shot still points at the old location, leaving the end of the word at the edge. At the same spot and aim with a 55° field (A10) both words fit without overlap. The sliding door seam now falls between Baggage and Claim from A5.

I also projected the old and new sign corners through `Follow.update` for a 1.65 m walker going straight up z −8 at 1.5 m/s, x 120–133 in 5 cm steps. In portrait (390 × 844), the complete Departures panel never entered the original frame. Now both fit together through x 130.15 (204 of 261 samples). In 16:9 the last point with both in frame moved from x 128.20 to 130.15. This checks framing separately from obstruction. At the threshold the signs are overhead.

**Roadside fuel prices.** Both sides of the mast at (104.2, 2.2) quoted $4.29 for premium and $3.99 for diesel, ten cents more per gallon than learners hear in `src/content/situations/s71b-gas.ts` (301–303) and see at the counter in `maple/r-gas-station.ts` (203). In `maple/s3-gas.ts` I changed those two prices only. I ran `prices(k)` and compared the two resulting sets of labels with the lesson and the indoor board. Both now show $3.49 regular, $4.19 premium, $3.89 diesel. R5 and the reverse view from (101.85, 1.65, 0.3) confirm both changed rows. Plus is unquoted in the lesson and unchanged. Type check clean.

**Luggage trolleys.** In A8 and A9 a deck emerged from the hydrangea. The six rigid decks were 86 cm long and spaced just 27 cm apart at exactly the same height. A player walking past could see edges cutting across the trays. I counted 128 trolley vertices inside the tub's maximum radius below its rim, up to 19.7 cm in. The front wheel also stopped 3 cm below the tray.

In `town/east.ts` I parked two carts separately in the gap between the same tubs. Each has forks supporting the wheels, bars connecting the grip to the deck and a small hand luggage rack. The decks now have 29.8 cm between them. The closest low vertices are 21 cm outside both tub envelopes, with the wheels down at pavement height (0.152 m). The carts went from 1,848 to 1,212 triangles together. A8 and A9 show clear bricks between the rack and tub on both tiers. Type check clean.

**Taxi rank.** The street lamp at (124, −0.4) crossed the T from beside the driver and the i from across the lane. In `town/plan.ts` I put the lamp at (125.95, 0.13) so its iron shaft holds the north edge of the sign, as in the taxi reference. In `street.ts` I removed the redundant thin post there. The board and driver stay put.

The same `airport.ts` check now casts 101 rays across the middle of the painted face against the shelter, sign supports and street lamp. T3 went from 17 cuts to 0, T8 from 11 to 0, (121.9, 1.65, −1.2) from 9 to 0. T1 from the exit stayed clear. Putting just the old lamp position back in memory reproduced all three failures. The stand and lamp use 112 fewer triangles. The pavement check found no object or path conflicts. Type check clean.

**ATM by the door.** At less than a metre in A6, the machine was a plain blue box with a blank face and a black bar. In `town/east.ts` I kept the housing and added the Harbor Bank welcome from `rooms/bank.ts`, a keypad, a card reader and the cash slot. This is still scenery. The reader shows no instruction to interact.

With the new face the sign sheet still packs at 112.72 pixels per metre on phone and 234.83 on computer (386 to 387 town signs). From twelve nearby positions the casing blocked 0 of 540 sample rays to the display and 0 of 540 to the ATM label. The A6 repeats show the keypad and both slots. Letter edges are softer on the phone tier at this distance. Type check clean.

### Ground and access

I regenerated only English `town/ways.json` with `tools/real/maple/paths.ts`. I took "ways stay where they are" to mean keeping all routes and entrances while updating the collision data for the corrected shapes. The map passed its read-back and `--check`, from 1,056,698 triangles to 1,056,014 (684 fewer). The file grew 42 bytes. Comparing decoded cells with the base gave 104 changes around the carts, 14 at the ATM and 61 at the rank. None elsewhere.

I sampled `Ways.floor` and `Ways.room` in both directions every 5 cm along nine segments. The straight approach from x 100.1 to 133.5 at z −8 kept at least 50 cm clearance from the centre. The forecourt at x 131.6 from z −17 to 1.1 kept 46 cm. From the entrance via (129.1, −1.35) to the rank, the lane beside the driver, the fare board, the ATM and both carts stayed open. The closest point was 36 cm from the ATM, above the 26 cm minimum. Largest step 13 cm. All nine minima matched the base. I also ran those nine segments with the game’s `Walk` and `Follow` on `townGround()` with no moving obstacles. In both directions at 12, 30 and 60 steps per second, walking and running, all 108 runs ended within 22 cm of the target (14,687 steps). The direct diagonal past the canopy post and the line through the seating were tight before and remain so.

`EDITION=en node tools/real/check_pavements.mjs` checked 1,241 objects and 64 routes with and without cars, both tiers, with no conflicts. `tools/real/maple/doors.ts` passed as well.

## Walk in progress

The four destinations on the Harbor Cab board match the English s66 fares in cents (2450, 1850, 2175, 2050).

I used the same cameras with `tools/real/town_at.mjs` on phone and computer.

| View | Eye → aim, field of view | Before | After | What stands out |
|---|---|---:|---:|---|
| A1 | 123, 1.65, -8 → 134, 4.13, -8, 35° | 3.5 | 8.8 | Only the ends of Arrivals show around the shade. Both words are clear below the brass lamps. |
| A2 | 123, 1.65, -3.85 → 134, 4.13, -0.95, 35° | 3.5 | 7.5 | The right shade and column leave only De on the taxi approach. The arch is clear. Only the end of the moved word fits this crop. See A10. |
| A3 | 122.2, 2.1, -7.2 → 134, 3.8, -6.8, 50° | 6.1 | 8.6 | A stem cuts Arrivals even at shoulder height. Both words line up above the entrance. |
| A4 | 128.1, 1.65, -6.8 → 134, 2.6, -7.8, 58° | 7.7 | 8.4 | Readable at the kerb, but the ATM looks like an empty box. Both words and furnished ATM in one glance. |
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
| R6 | 105.5, 1.65, -13.65 → 113, 1.5, -13.6, 59° | 6.6 | — | Maple trunks cut the welcome board. |
| R7 | 100.1, 1.65, -3.9 → 128, 2.25, -8, 45° | 7.6 | 7.8 | Taxi bay paint reads clearly. Tree hides the end of the high airport name. Names under the canopy now clear of lamps. |
| R8 | 101.75, 1.65, -11 → 85, 1.8, -8, 54° | 8.1 | 8.1 | Unbroken kerb and a clear view into town past the rental shop. Unchanged. |
