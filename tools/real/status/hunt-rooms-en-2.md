no new light

# Maple Harbor · rooms-en-2

Round two on `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes in the assignment. The sample server needs `REAL_EDITION=en` and the command-line room checks need `EDITION=en` with `tools/edition-hook.mjs`. I treated the four English interiors and their own props as the scope. I kept the original edition, people, lessons and paths out of it.

## Repairs

- **Gaps at checkout and black packets.** I removed the phone-only omissions in `src/editions/en/game/real/maple/r-market-shelves.ts`, lightened the dry backing and lifted the print in proportion to the setback. In `rooms/market.ts` I used the existing phone curve cleanup to pay for the extra stock. `tools/real/maple/market_shelves.ts` failed with 307 missing printed faces, now passes with zero of 1,718 missing and 257,755 phone triangles, 4,827 fewer. The packed positions and light coordinates match the original.

- **Dairy and eggs.** Both tiers lose the doors against the shelves. The clear panes were only 7% opaque and the dark metal uprights merged with the case. In `maple/r-market-shelves.ts` I used the 17% pane, cool silver edges, pale handles, a perforated liner on the existing back and a cooler lift on the jugs and cartons. Same six doors, lights and handles. The packing check gives the same geometry and light coordinates, 257,755 phone triangles and zero missing faces out of 1,719 including the new liner. Same resolution. Follow-up views are rendering.

- **Trattoria wine rack.** Five rows read as tiny red and white papers on black behind the host. The side view on computer confirmed that even the brass caps nearly vanished. In `rooms/trattoria.ts` I used a pale pine backing and oak returns and lifted the colour of the bottles inside the recess alone. The room still has 17,410 fixed pieces. Position, light packing, lamps and obstacles have the same digest. The kitchen still uses the original bottle finish.

## First checks

- **Market.** In `maple/r-market-shelves.ts`, a row of five or more loses every fourth package on phones. Wine and beer lose two in seven. That leaves holes exactly where the bake expects stock. The dairy case already has six doors, handles, milk jugs, egg cartons, labels and lamps.
- **Market door.** The threshold view (0, 1.65, 7.77) shows the whole Self-Checkout sign, the ATM name and part of the 24-hour notice. The follow view from (0, 5.25) also leaves all the words clear. The ATM was already lettered on both sides in `e10823fcf` and relit in `0c02796fd`. Its cabinet tops out at 1.69 m. The self-checkout board starts at 2.53 m. I kept this first fix.
- **Trattoria.** The wall recess on the left has 60 bottles, five rows of twelve. Its back, sides and shelves were dark wood. The doorway shows the full name, but approaching on the left puts the brass rod across the last letters.

## Method

I used `tools/real/room.mjs` with guests and the woman learner. Six views per room on the phone tier at 800 × 450 and four on computer at 1120 × 630 include the follow and talking cameras and close views from 1.65 m. I recorded the packed positions and light coordinates, lamps, glass and obstacles for comparison. No pictures in Git.

| Room | Phone triangles in room | Computer triangles in room | Fixed pieces |
| --- | ---: | ---: | ---: |
| market | 262,582 | 394,726 | 34,513 |
| trattoria | 172,074 | 348,290 | 17,410 |
| sunny-cup | 203,423 | 403,635 | 20,233 |
| the-pier | 142,382 | 263,416 | 21,936 |

These counts include loose pieces, before people and shadow passes.

## Evidence

- On the phone at (-2.6, 3.35), the holes break each run of packets. At the conversation with Marcus the chips in the middle are almost as dark as the backing. In the case behind, 24 of 84 milk labels disappear with their jugs. Counting the whole aisle display gives 307 omitted printed faces out of 1,718, including the backs of some cartons.
- At (-6.92, 3.17) the pale papers read across five rows, but it is hard to follow the shoulders up to the corks. The median centre sample in the computer light map is 33/255 on the glass and 65/255 on the printed labels (RGB weighted 3:6:1, before the room shader).
- `check_room.ts` found no unsupported pieces in any of the four rooms. It also reported 23, 42, 45 and 21 back faces respectively. These are possible sights from random points, including inside furniture. I used the actual player views to judge them.

## Marks out of ten

### market

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone lanes (-2.6, 3.35) | 5.6 | — | Checkout gaps cut through the display behind the cashier. |
| Phone dairy (3.3, -4.08) | 5.2 | — | A dark wall with grey jugs. Glass, pulls and chilled edges disappear. |
| Phone atm (0, 7.77) | 8.3 | — | Lettered ATM at right. Full overhead sign through the door. |
| Phone walk (0, 5.25) | 6.1 | — | A good route to the counters, but two black bands beyond the apples. |
| Phone grains (-0.3, -2.81) | 5.9 | — | Alternating missing pasta and rice, with innermost boxes nearly black. |
| Phone marcus (-2.6, 2.89) | 6.1 | — | Cashier and terminal clear. Near-black chips and missing juice flank the face. |
| PC shelves (-1.56, 2.88) | 6.7 | — | All positions filled but recessed bags and rice fronts turn black. |
| PC milk (0.04, -6.14) | 6.3 | — | Caps and handles nearly vanish. Grey milk by the cheese. |
| PC door (0, 6.42) | 8.1 | — | Self-Checkout reads fully. A column overlaps Wine at this angle. |
| PC produce (-6.99, 2.5) | 6.7 | — | Good produce labels, but black and jagged lettuce centres. |

### trattoria

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone rack (-6.92, 3.17) | 5.3 | — | The white labels float in a black recess. Neck and foil disappear. |
| Phone name (0, 5.42) | 8 | — | The pass and name read from spawn, just left of the stem. |
| Phone walk (-0.45, 4.75) | 6.8 | — | Pendant stem through the end of Trattoria on the walk in. |
| Phone table (1.17, 1.86) | 8.2 | — | Checks drape round the chairs. Cutlery is fine but the glass is faint. |
| Phone desk (-4.61, 4.95) | 6.3 | — | Desk book and lamp well placed. The rack behind them loses bottle outlines. |
| Phone marco (-2.49, 2.18) | 8.2 | — | Clear speaker and kitchen. Ticket slips are small. |
| PC wine (-8.09, 2.49) | 5.8 | — | Sailboats are crisp up close. The dark foils and glass disappear into the grain. |
| PC pass (-1.12, 0.42) | 8.6 | — | Full painted name between the lights here. Order slips and oven fire read clearly. |
| PC kitchen (-2.09, -5.24) | 8.3 | — | Tickets meet the lintel. The open oven and hanging pans have convincing contact. |

### sunny-cup

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone walk (-0.77, 3.31) | 6.6 | — | Clear walk to Mia. The pendant clips the far end of the Wi-Fi card. |
| Phone case (-1.6, -1.82) | 7.6 | — | Pastries and prices line up. Little reflection on the curved glass. |
| Phone till (0.08, -1.91) | 8.2 | — | Two legible totals and a clear route to payment. The wire meets the worktop. |
| Phone table (4.17, 1.11) | 7.7 | — | Set cups and saucer sit correctly. Dark flowers lose detail. |
| Phone corner (4.23, -2.21) | 8.3 | — | Daylight and lamp frame the two chairs. The papers catch the sun. |
| Phone mia (-0.15, -2.02) | 8.4 | — | Mia, receipt and total clear. Bottles repeat. |
| PC door (0, 5.46) | 6.7 | — | Counter and mural work from the door. Same missing final digits behind the shade. |
| PC menu (-2.91, -1.74) | 8.8 | — | Drink sizes line up with prices. Pastries below the food list are easy to pick out. |
| PC espresso (-4.31, -1.76) | 8.2 | — | Espresso badge, feet and cup rack stand out. Grinder bodies are quite flat. |
| PC window (-3.61, 3.74) | 7.6 | — | Brackets, sockets and stool spacing work. Upright newspaper at the left edge, no visible reader. |
