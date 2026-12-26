no new light

# Maple Harbor · rooms-en-2

I took the assigned 50 minutes as the limit for round two and checked the four English interiors at `edb71bce7` on `origin/realistic-sample`. The English room builders live under `src/editions/en/game/real/`. File names below are relative to that directory. The scope includes the room props. I left the shared game, lessons, people, doors, counters, seats and routes alone.

## Repairs

**Market · the dairy case.** From the aisle and from arm’s length the milk was grey and the handles disappeared. The six existing glass doors had 7% opacity against dark uprights. In `maple/r-market-shelves.ts` I used the 17% pane, silver edges, pale pulls and cooler highlights on the jugs. I drew a perforated liner on the existing back to catch the light beneath each shelf. Same lamps, cartons, jugs and doors. Looking down the aisle, the pale handles and cool door edges now stand out. In the 552 × 220 crop at pixel (138, 172) of the phone view, the share of pixels under grey level 24/255 fell from 45.1% to 3.0%. The computer close-up shows the cap colours, jugs and their handles through the glazing.

**Trattoria · the wine rack.** Five rows of labels looked detached behind the host. At (−6.92, 3.17) it was hard to follow the shoulders up to the corks. The median centre sample in the computer light map was 33/255 on the glass and 65/255 on the printed labels (RGB weighted 3:6:1, before the room shader). I used a pale pine backing and oak returns in `rooms/trattoria.ts` and lifted the colour of the 60 bottles inside that recess. The display in the kitchen keeps its original finish. In the 390 × 350 crop at (204, 44) in the phone rack view, pixels under grey level 24/255 fell from 81.5% to 26.6%. Now one can follow the glass to the neck on all five shelves.

**The Pier · bird outside the window.** From (−6.70, −1.57) the cormorant’s head and neck made a black streak across the water. In the actual west panorama it is upright on a nearby piling. The window put the bird’s head much further away than its neck because it projected the nearest scenery onto the ground up to 30 m away. In `rooms/pier.ts` I set the west distance to 6.6 m, just beyond the farthest corner of the windows (6.42 m from the projection centre). Two points on the bird, (591, 246) and (585, 286) in a 750 × 500 preview of that panorama, projected 135 pixels apart horizontally in the phone view. The same calculation gives 6 pixels now. The repeat shows an upright head and a yellow beak. I also looked from (−6.9, −0.65) and (−6.95, 2.1). The bird passes behind the sash and looks quite large up close. The distant boat shifts with the same panorama. The other sides have no such bird and keep their original distances.

**Market · checkout shelves.** The gaps appeared on the phone because every fourth packet on long rows and two bottles in seven vanished. The missing goods left their baked shadows behind. Counting the whole aisle display gave 307 omitted printed faces out of 1,718, including 24 of 84 milk labels. I kept all the stock in `maple/r-market-shelves.ts`, lightened the dry backing and lifted the print on bags and packets, especially those set back by 8 cm. In `rooms/market.ts` the existing phone curve cleanup removes zero-area triangles to cover the cost. From the till the two runs are continuous. In the 243 × 55 crop at (455, 192) beside the cashier, mean grey rose from 52 to 80 out of 255. On computer at (115, 238), 830 × 122, it rose from 64 to 83. The recessed chips now have legible names in the conversation with Marcus.

**Sunny Cup · hidden Wi-Fi password.** From both the door and the follow camera a pendant clipped the end of `sunnycup22`. In `src/content/situations/s72-cafe.ts` the guest is told the password is on the board and asked to spell it. I kept its spelling and the network name and enlarged the password in `rooms/cafe.ts`. On the sampled lines the shade starts at 80% of the card on the walk in and 87% at the door. The final digit now fits within 72.8%. A signal symbol occupies the far end. The repeat shows the whole password including both digits from the original follow position. I also read it from the doorway and close to the window at (4.45, −2.62). The † doorway repeat used the same lens and 1120 × 630 frame with phone rendering.

**Market · lettuce.** The centres in the produce stand at (−6.99, 2.50) had black patches. In `maple/r-market-produce.ts` I gave the closed heart the same minimum room light as the bread, varied the greens and shaded the ribs. The first repeat showed green hearts. It also exposed one extra leaf back in the numerical check, so I kept the minimum on the closed part only and restored two-sided leaves. The final support and face list matches the baseline line for line, with no unsupported parts and 23 possible back faces. The starred mark is for the first repeat, before that last leaf adjustment.

**Trattoria · name over the pass.** From (−0.45, 4.75) the pendant stem crossed the end of Trattoria. In `maple/r-trattoria.ts` I kept both lines to the left and painted an olive sprig at the right. From the follow camera, rays to the board first met the stem at 80.5% of its width. The name used to reach 95.25% and now stops at 75.15%. The repeat shows the rod between the last letter and the olive sprig. The full name still clears the lights from the doorway.

## Open observations

At the extreme right of the computer market doorway picture a single orange appears against the wall. The café window picture includes an open newspaper without a visible reader at the left. The scenes assign fruit to Ines and a paper to Teo. These may be guest props at the edge of view. Sam’s fingers overlap the rim of the plate at The Pier in the phone table picture. The conversation angle shows both hands resting above it. There is a small triangular opening by Whitaker’s collar in the computer conversation view. I left guest props, clothing and poses for the people pass.

## Sound on inspection

**Market door.** At (0, 1.65, 7.77) the full Self-Checkout sign, the ATM name and part of the 24-hour notice are visible. The follow view from (0, 5.25) and computer view at (0, 1.65, 6.42) also leave the sign clear. The cabinet tops out at 1.69 m and the sign starts at 2.53 m. The ATM was already lettered on both sides in `e10823fcf` and relit in `0c02796fd`. I kept that fix.

The café prices, pastry labels, payment display and table settings read well from the counter. The Trattoria’s order slips and pans meet their supports. Its kitchen, dining tables and approach to the host are clear. From The Pier’s entrance the dock lights frame the name. On the walk the cord crosses the empty left margin at 17.5%. The labels on the ice are legible, with a different fish or shellfish behind each.

## Checks

I ran the sample with `REAL_EDITION=en` and took the baseline views with `tools/real/room.mjs --guests --hero=woman`. Six phone views at 800 × 450 and four computer views at 1120 × 630 per room include the follow and talking cameras and close views from 1.65 m. I used the game’s Follow camera and rays to the signs at half-percent intervals to check obstructions across five heights.

| Room | Phone triangles before → after | Computer triangles | Fixed pieces |
| --- | ---: | ---: | ---: |
| market | 262,582 → 257,755 | 394,726 | 34,513 |
| trattoria | 172,074 → 172,074 | 348,290 | 17,410 |
| sunny-cup | 203,423 → 203,423 | 403,635 | 20,233 |
| the-pier | 142,382 → 142,382 | 263,416 | 21,936 |

- These counts include loose pieces before people and shadow passes. I compared the fixed positions, indices, light coordinates and packed rectangles together with the lamps, windows, fans, obstacles and people. The before and after digests match for all four rooms.
- `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/market_shelves.ts` failed before and now reports zero omitted printed faces out of 1,719 including the liner. It also checks the phone triangle cost after the room detail pass.
- `check_room.ts` found no unsupported pieces. It reported 23, 42, 45 and 21 possible back faces respectively, including from inside furniture. I used player views to judge them.
- Follow-up checks keep the same lens and position. I limited the extra cast to Marcus on the phone at the market and left out bystanders for the other repeats. I used the follow camera’s measured position and direction for the café repeat. Scores in the After column refer to the room surfaces. An em dash means there is no separate follow-up score for that view.
- Across the seven game files, the combined source grew by 2,973 bytes, or about 1.2 KB gzipped. Even counting the existing curve module in full adds only about 2 KB gzipped. No new asset downloads, shader changes or reductions in resolution.
- `bash tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no output on the final code. `git diff --check` passed.
- I inspected 40 original frames, ten per room. The highest measured counts were 510,911 on phone and 1,087,297 on computer, both at Sunny Cup. The Trattoria wine rack and name were rechecked on phone. The computer close-up of the bottles was not repeated.

## Marks out of ten

### market

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone lanes (-2.6, 3.35) | 5.6 | 8.2 | Checkout gaps cut through the display behind the cashier. |
| Phone dairy (3.3, -4.08) | 5.2 | 8.1 | A dark wall with grey jugs. Glass, pulls and chilled edges disappear. |
| Phone atm (0, 7.77) | 8.3 | 8.4 | Lettered ATM at right. Full overhead sign through the door. |
| Phone walk (0, 5.25) | 6.1 | 8.1 | A good route to the counters, but two black bands beyond the apples. |
| Phone grains (-0.3, -2.81) | 5.9 | 8.3 | Alternating missing pasta and rice, with innermost boxes nearly black. |
| Phone marcus (-2.6, 2.89) | 6.1 | 8.4 | Cashier and terminal clear. Near-black chips and missing juice flank the face. |
| PC shelves (-1.56, 2.88) | 6.7 | 8.3 | All positions filled but recessed bags and rice fronts turn black. |
| PC milk (0.04, -6.14) | 6.3 | 8.1 | Caps and handles nearly vanish. Grey milk by the cheese. |
| PC door (0, 6.42) | 8.1 | — | Self-Checkout reads fully. A column overlaps Wine at this angle. |
| PC produce (-6.99, 2.5) | 6.7 | 7.9* | Good produce labels, but black and jagged lettuce centres. |

### trattoria

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone rack (-6.92, 3.17) | 5.3 | 8.4 | The white labels float in a black recess. Neck and foil disappear. |
| Phone name (0, 5.42) | 8 | 8.6 | The pass and name read from spawn, just left of the stem. |
| Phone walk (-0.45, 4.75) | 6.8 | 8.4 | Pendant stem through the end of Trattoria on the walk in. |
| Phone table (1.17, 1.86) | 8.2 | — | Checks drape round the chairs. Cutlery is fine but the glass is faint. |
| Phone desk (-4.61, 4.95) | 6.3 | 8 | Desk book and lamp well placed. The rack behind them loses bottle outlines. |
| Phone marco (-2.49, 2.18) | 8.2 | — | Clear speaker and kitchen. Ticket slips are small. |
| PC wine (-8.09, 2.49) | 5.8 | — | Sailboats are crisp up close. The dark foils and glass disappear into the grain. |
| PC pass (-1.12, 0.42) | 8.6 | — | Full painted name between the lights here. Order slips and oven fire read clearly. |
| PC kitchen (-2.09, -5.24) | 8.3 | — | Tickets meet the lintel. The open oven and hanging pans have convincing contact. |
| PC marco_host (-4.38, 3.16) | 7.7 | — | The host and book stay in focus. The blurred labels look detached behind her. |

### sunny-cup

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone walk (-0.77, 3.31) | 6.6 | 8.4 | Clear walk to Mia. The pendant clips the far end of the Wi-Fi card. |
| Phone case (-1.6, -1.82) | 7.6 | — | Pastries and prices line up. Little reflection on the curved glass. |
| Phone till (0.08, -1.91) | 8.2 | — | Two legible totals and a clear route to payment. The wire meets the worktop. |
| Phone table (4.17, 1.11) | 7.7 | — | Set cups and saucer sit correctly. Dark flowers lose detail. |
| Phone corner (4.23, -2.21) | 8.3 | — | Daylight and lamp frame the two chairs. The papers catch the sun. |
| Phone mia (-0.15, -2.02) | 8.4 | — | Mia, receipt and total clear. Bottles repeat. |
| PC door (0, 5.46) | 6.7 | 8.3† | Counter and mural work from the door. Same missing final digits behind the shade. |
| PC menu (-2.91, -1.74) | 8.8 | — | Drink sizes line up with prices. Pastries below the food list are easy to pick out. |
| PC espresso (-4.31, -1.76) | 8.2 | — | Espresso badge, feet and cup rack stand out. Grinder bodies are quite flat. |
| PC window (-3.61, 3.74) | 7.6 | — | Brackets, sockets and stool spacing work. Upright newspaper at the left edge, no visible reader. |

### the-pier

| View and eye or learner (x, z) | Before | After | First impression |
| --- | ---: | ---: | --- |
| Phone walk (-1.01, 5.16) | 8.2 | — | Four lights over the counter. The wire passes through the left margin, clear of the name. |
| Phone counter (0.46, 5.24) | 7.8 | — | Readable seafood cards on the ice. Oyster halves repeat a flat pale centre. |
| Phone table (1.09, -2.86) | 7.6 | — | Detailed place settings against the sun. Sam’s fingers overlap the plate in this pose. |
| Phone kitchen (6.14, -0.33) | 7.8 | — | Tickets and grill are visible behind the chef. Dark doors lose their edges. |
| Phone sea (-6.7, -1.57) | 5.3 | 7.8 | A bird on the near wharf stretches into a black streak across the water. |
| Phone sam (0.66, -2.3) | 8.2 | — | Sam’s face and sea horizon stay clear. Fingers rest across the plate edge. |
| PC door (0, 6.5) | 8.6 | — | The shades frame The Pier. All four cards read across the ice. |
| PC register (2.4, 5.26) | 8.3 | — | The $57 total reads across the till. The reader sits beside the receipt roll. |
| PC meal (3.9, 0.61) | 8 | — | The menu code, lamp and cutlery sit on the wood. Some of the glass outlines are faint. |
| PC whitaker (6.18, -1.1) | 8.1 | — | The pans and grill frame Whitaker without crossing his face. A small gap shows at the collar. |
