# Puerto Colibrí · Eight more counters

**No additional overnight light maps needed.** In all 16 rooms the fixed vertices, light coordinates and packed rectangles match the originals before the display meshes are refined. New props borrow the light of the surface underneath. Old props keep their place in the bake, so small contact shadows can be approximate. No seats, tables, paths, conversations or characters changed.

I photographed each room from the door and at the counter in its own baked light, with guests, on both tiers. The camera height is 1.75 m at the door and 1.6 m when talking. The scores are my visual judgement, weighted twice as heavily at the counter. The eight scores average 7.8/10. Each pair of links opens the door and conversation views.

| Room | Score /10 | What changed | Computer before | Computer after | Close |
|---|---|---|---|---|---|
| gym | 5.1 → 7.6 | The screen shows that pass 0274 just checked in. Two colours of rolled cotton, sewn labels, a keyboard, mouse and a half-full coffee cup break up the grey repeats. | [in](out/before2-pc-gym/door.jpg) · [desk](out/before2-pc-gym/counter.jpg) | [in](out/after2-pc-gym/door.jpg) · [desk](out/after2-pc-gym/counter.jpg) | [towels](out/after2-pc-gym/towels.jpg) |
| airport | 5.2 → 7.9 | The claim stub in shadow matches the stitched leather tag in sunlight. Added a strap, report tray, pen, shelf numbers, wire clamps and lamp sockets. | [in](out/before2-pc-airport/door.jpg) · [desk](out/before2-pc-airport/counter.jpg) | [in](out/seal2-pc-airport/door.jpg) · [desk](out/seal2-pc-airport/counter.jpg) | [claim](out/seal2-pc-airport/claim.jpg) |
| post-office | 5.3 → 7.9 | A parcel for Mérida has folded kraft paper, tape, twine and a waybill. The airmail envelope curls at the corner. | [in](out/before2-pc-post-office/door.jpg) · [desk](out/before2-pc-post-office/counter.jpg) | [in](out/seal2-pc-post-office/door.jpg) · [desk](out/seal2-pc-post-office/counter.jpg) | [letter](out/seal2-pc-post-office/letter.jpg) |
| office | 5.5 → 7.8 | Satin wood and a sewn desk mat keep the window reflection off the marked proof. The pitcher has a spout, ice and lime. The glasses have different pours. | [in](out/before2-pc-office/door.jpg) · [desk](out/before2-pc-office/counter.jpg) | [in](out/trim2-pc-office/door.jpg) · [desk](out/trim2-pc-office/counter.jpg) | [glass](out/trim2-pc-office/glass.jpg) |
| police | 5.7 → 7.7 | The spare radio has a cradle, volume wheel, talk switch, channel and charging light. The worn stamp matches the copy of folio 0317. | [in](out/before2-pc-police/door.jpg) · [desk](out/before2-pc-police/counter.jpg) | [in](out/after2-pc-police/door.jpg) · [desk](out/after2-pc-police/counter.jpg) | [radio](out/after2-pc-police/radio.jpg) |
| bank | 5.9 → 7.7 | The receipt and four two-tone coins sit inside a rolled metal tray. The microphone clips to the upright, with enamel lines on the side panes and an open centre. | [in](out/before2-pc-bank/door.jpg) · [desk](out/before2-pc-bank/counter.jpg) | [in](out/seal2-pc-bank/door.jpg) · [desk](out/seal2-pc-bank/counter.jpg) | [change](out/seal2-pc-bank/change.jpg) |
| pharmacy | 6.1 → 8.0 | The jars, drawer labels and scissors cartons have separate prints. A ribbed cap, two open blisters, order 214 and a receipt show a sale under way. | [in](out/before2-pc-pharmacy/door.jpg) · [desk](out/before2-pc-pharmacy/counter.jpg) | [in](out/seal2-pc-pharmacy/door.jpg) · [desk](out/seal2-pc-pharmacy/counter.jpg) | [order](out/seal2-pc-pharmacy/order.jpg) |
| gas-station | 6.2 → 7.8 | The grill holds browned links across the rollers. The split bun, sesame seeds and two sauces sit in folded paper. The till has vents, a lead, a sale total and a receipt. | [in](out/before2-pc-gas-station/door.jpg) · [desk](out/before2-pc-gas-station/counter.jpg) | [in](out/seal2-pc-gas-station/door.jpg) · [desk](out/seal2-pc-gas-station/counter.jpg) | [lunch](out/seal2-pc-gas-station/lunch.jpg) |

The three counter rounds for each place are in `out/r2-a-pc-ROOM`, `out/r2-b-pc-ROOM` and `out/r2-c-pc-ROOM`. Later passes fixed the checkerboard liner, heater case and supports at the office, airport and pharmacy. [Studio proof](out/trim2-pc-office/pad.jpg) · [Window microphone](out/seal2-pc-bank/speaker.jpg) · [Drawer cards](out/seal2-pc-pharmacy/labels.jpg) · [Rollers](out/seal2-pc-gas-station/grill.jpg).

## Costs in triangles

The highest walking views across both sets were [424,732 on phone](out/blend2-phone-market/log.txt) and [1,483,598 on computer](out/trim2-pc-office/log.txt). The office had the highest opening draw on each tier, [510,079 on phone](out/finish2-phone-office/log.txt) and 1,547,995 on computer. The room counts include the loose pieces. Peak is the highest of the door, conversation and return views, including people. First shows the opening draw separately because it can also draw shadows. The guests move between shots, so use the room columns for the exact scenery cost.

| Room | Phone room | Phone peak | Phone first | Computer room | Computer peak | Computer first |
|---|---:|---:|---:|---:|---:|---:|
| gym | 86,980 → 109,248 | 152,938 → 175,158 | 235,945 → 280,427 | 143,214 → 169,204 | 370,386 → 396,328 | 485,943 → 638,543 |
| airport | 183,278 → 180,696 | 313,414 → 310,832 | 493,250 → 488,462 | 435,048 → 431,111 | 1,010,417 → 1,087,659 | 1,552,923 → 1,165,492 |
| post-office | 91,552 → 92,700 | 202,988 → 204,146 | 276,834 → 279,118 | 137,606 → 142,058 | 539,890 → 544,342 | 708,944 → 717,836 |
| office | 152,109 → 141,806 | 397,648 → 387,501 | 532,065 → 510,079 | 321,871 → 213,438 | 1,409,972 → 1,483,598 | 1,905,880 → 1,547,995 |
| police | 61,606 → 64,880 | 152,403 → 155,677 | 192,900 → 199,436 | 96,524 → 103,122 | 344,441 → 351,039 | 471,275 → 449,249 |
| bank | 107,963 → 113,399 | 200,249 → 205,685 | 264,884 → 275,766 | 165,767 → 178,361 | 462,213 → 474,807 | 622,295 → 718,385 |
| pharmacy | 120,032 → 123,238 | 191,001 → 194,207 | 301,843 → 307,801 | 208,084 → 212,884 | 403,007 → 407,807 | 604,759 → 615,009 |
| gas-station | 159,112 → 170,323 | 235,857 → 247,068 | 371,111 → 393,722 | 261,934 → 277,757 | 508,519 → 524,342 | 759,892 → 826,514 |

| Phone pairs | Before | After | JS loaded with room, gzip bytes on either tier |
|---|---|---|---:|
| gym | [in](out/before2-phone-gym/door.jpg) · [desk](out/before2-phone-gym/counter.jpg) | [in](out/after2-phone-gym/door.jpg) · [desk](out/after2-phone-gym/counter.jpg) | 193,225 → 199,244 (+6,019) |
| airport | [in](out/before2-phone-airport/door.jpg) · [desk](out/before2-phone-airport/counter.jpg) | [in](out/seal2-phone-airport/door.jpg) · [desk](out/seal2-phone-airport/counter.jpg) | 203,114 → 210,090 (+6,976) |
| post-office | [in](out/before2-phone-post-office/door.jpg) · [desk](out/before2-phone-post-office/counter.jpg) | [in](out/seal2-phone-post-office/door.jpg) · [desk](out/seal2-phone-post-office/counter.jpg) | 208,730 → 214,506 (+5,776) |
| office | [in](out/before2-phone-office/door.jpg) · [desk](out/before2-phone-office/counter.jpg) | [in](out/finish2-phone-office/door.jpg) · [desk](out/finish2-phone-office/counter.jpg) | 223,749 → 231,864 (+8,115) |
| police | [in](out/before2-phone-police/door.jpg) · [desk](out/before2-phone-police/counter.jpg) | [in](out/after2-phone-police/door.jpg) · [desk](out/after2-phone-police/counter.jpg) | 214,002 → 219,563 (+5,561) |
| bank | [in](out/before2-phone-bank/door.jpg) · [desk](out/before2-phone-bank/counter.jpg) | [in](out/seal2-phone-bank/door.jpg) · [desk](out/seal2-phone-bank/counter.jpg) | 204,502 → 210,213 (+5,711) |
| pharmacy | [in](out/before2-phone-pharmacy/door.jpg) · [desk](out/before2-phone-pharmacy/counter.jpg) | [in](out/seal2-phone-pharmacy/door.jpg) · [desk](out/seal2-phone-pharmacy/counter.jpg) | 208,835 → 214,871 (+6,036) |
| gas-station | [in](out/before2-phone-gas-station/door.jpg) · [desk](out/before2-phone-gas-station/counter.jpg) | [in](out/seal2-phone-gas-station/door.jpg) · [desk](out/seal2-phone-gas-station/counter.jpg) | 229,971 → 236,634 (+6,663) |

I profiled the office first. The number of guests in view varies. Another original door view reached [1,592,925 triangles](out/start-pc-office/log.txt) with guests. The final [door shot](out/trim2-pc-office/door.jpg) draws 1,483,598. Scenery alone fell from 321,871 to 213,438 triangles. I removed zero-area triangles, reduced points along bent rails and stems, then spent fewer on small leaves, pots, chair parts and stacked cups. The large palm keeps its curve. The office and airport on computer reuse the full-size sun shadow drawn for the reflections.

## Downloads

- Minified JS on phone and computer, in bytes · 1,828,746 → 1,882,301 (+53,555)
- gzip 9 on phone and computer, in bytes · 725,341 → 747,817 (+22,476)
- Brotli 6 on phone and computer, in bytes · 704,162 → 725,966 (+21,804)
- Room WebPs on phone, in bytes · 3,282,224 → 3,282,874 (+650)
- gzip JS plus all room WebPs on phone, in bytes · 4,007,565 → 4,030,691 (+23,126)
- Room WebPs on computer, in bytes · 16,332,006 → 16,336,724 (+4,718)
- gzip JS plus all room WebPs on computer, in bytes · 17,057,347 → 17,084,541 (+27,194)

I measured the same ES2022 split bundle of `rooms/index.ts` and `rooms/room.ts` with esbuild in memory. Packages were external. The total counts each shared chunk once. Actual transfer depends on cache and compression. The WebP delta is from the first eight bakes delivered during this pass. I added no asset files, packages or shaders and kept the resolutions.

## First eight in the new light

Both pictures in each comparison use the new bake delivered during the session. Each folder also includes the door and counter. The log beside each picture gives the draw calls.

| Place | What the bake showed and what I changed | Computer | Phone |
|---|---|---|---|
| dans-house | Darkened the achiote, painted fibres across the dish and veins along the leaf. Rounded the blue plate rims. | [before](out/lit3-pc-dans-house/plate.jpg) · [after](out/retouch2-pc-dans-house/plate.jpg) | [before](out/lit2-phone-dans-house/plate.jpg) · [after](out/retouch2-phone-dans-house/plate.jpg) |
| sunny-cup | Kept the crust on the filling on phones, rounded the pastry profiles, brightened the wrappers and put the bill for table four on the till. | [before](out/lit3-pc-sunny-cup/rolls.jpg) · [after](out/pastry2-pc-sunny-cup/rolls.jpg) | [before](out/lit2-phone-sunny-cup/rolls.jpg) · [after](out/pastry2-phone-sunny-cup/rolls.jpg) |
| pool-hall | Gave the shakers brushed cups and reflective caps. Rounded the basket limes and peanuts. | [before](out/lit3-pc-pool-hall/bar.jpg) · [after](out/retouch2-pc-pool-hall/bar.jpg) | [before](out/lit2-phone-pool-hall/bar.jpg) · [after](out/retouch2-phone-pool-hall/bar.jpg) |
| clinic | The trolley and couch sit well in the new light. Labelled the plain dressing cartons in the shade below. | [before](out/lit3-pc-clinic/head.jpg) · [after](out/seal2-pc-clinic/boxes.jpg) | [before](out/lit2-phone-clinic/head.jpg) · [after](out/seal2-phone-clinic/boxes.jpg) |
| library | Reduced glare on the sunlit bird plate and flat covers, leaving the upright titles bright. | [before](out/lit3-pc-library/guide.jpg) · [after](out/retouch2-pc-library/guide.jpg) | [before](out/lit2-phone-library/guide.jpg) · [after](out/retouch2-phone-library/guide.jpg) |
| station | Reduced the extra shadow under the tickets and change trays. Brightened the rolled brass lip. | [before](out/lit3-pc-station/coins.jpg) · [after](out/retouch2-pc-station/coins.jpg) | [before](out/lit2-phone-station/coins.jpg) · [after](out/retouch2-phone-station/coins.jpg) |
| market | Spent fewer points behind the vendor. The front mangoes went from 10 × 5 to 26 × 14 on computer. Smoothed the light around the skins. | [before](out/lit3-pc-market/mango.jpg) · [after](out/blend2-pc-market/mango.jpg) | [before](out/lit2-phone-market/mango.jpg) · [after](out/blend2-phone-market/mango.jpg) |
| car-rental | Lifted the buried key link, added button markings, a lead and a cream reservation card that reads in the shade. | [before](out/lit2-pc-car-rental/counter.jpg) · [after](out/seal2-pc-car-rental/bell.jpg) | [before](out/lit2-phone-car-rental/counter.jpg) · [after](out/seal2-phone-car-rental/bell.jpg) |

| Place | Phone room | Phone peak | Phone first | Computer room | Computer peak | Computer first |
|---|---:|---:|---:|---:|---:|---:|
| dans-house | 96,741 → 92,307 | 270,137 → 265,697 | 350,802 → 342,612 | 188,115 → 182,323 | 675,061 → 669,269 | 838,164 → 827,422 |
| sunny-cup | 201,177 → 198,860 | 320,236 → 317,919 | 499,357 → 496,961 | 401,261 → 423,638 | 797,832 → 820,209 | 1,240,732 → 1,255,002 |
| pool-hall | 131,586 → 126,888 | 271,390 → 266,740 | 373,849 → 364,909 | 189,274 → 187,187 | 674,463 → 672,448 | 829,986 → 826,446 |
| clinic | 108,980 → 108,980 | 215,882 → 215,882 | 322,624 → 322,624 | 201,408 → 201,408 | 536,249 → 536,249 | 828,769 → 828,769 |
| library | 59,910 → 59,910 | 92,334 → 92,334 | 150,154 → 150,154 | 105,814 → 105,814 | 198,632 → 198,632 | 300,244 → 300,244 |
| station | 104,479 → 104,479 | 211,927 → 211,927 | 303,253 → 303,253 | 198,621 → 198,621 | 681,784 → 681,784 | 974,840 → 974,840 |
| market | 321,487 → 313,538 | 432,681 → 424,732 | 739,441 → 424,732 | 449,285 → 495,640 | 951,324 → 997,679 | 1,267,643 → 1,371,397 |
| car-rental | 74,279 → 74,609 | 162,317 → 162,647 | 232,221 → 232,873 | 136,691 → 138,159 | 384,054 → 384,333 | 607,405 → 515,959 |

The market on phones now draws its full 2048 × 2048 sun shadow in a separate loading step. It costs the same shadow work, which used to fall on the first visible frame. [Key and fob](out/seal2-pc-car-rental/key.jpg) · [Café till](out/pastry2-pc-sunny-cup/till.jpg) · [Market stall](out/blend2-pc-market/onion.jpg).

## Checks and remaining work

- All 16 room routes and camera positions passed. The type check was clean after the requested audio filter. The missing audio manifest remains. Vitest passed 383 tests with 4 skipped.
- The support check included loose props. Fifteen rooms had no disconnected pieces at 3 cm. The airport fell from 5,527 to 1,262 flagged pieces. All remaining groups are outside the hall except the sky panel above the skylight. I checked the indoor supports for the [kiosk](out/side2-pc-airport/kiosk.jpg) and [belt](out/side2-pc-airport/belt.jpg), the [office rack](out/side2-pc-office/rack.jpg) and [baskets](out/side2-pc-pharmacy/baskets.jpg). The overhead check led to [wire clamps](out/seal2-pc-airport/wires.jpg) and [lamp sockets](out/seal2-pc-airport/socket.jpg). A rear view led to [paper backs](out/seal2-pc-gas-station/slip.jpg) on the receipts.
- People · 85 occupants checked over 24 moments each in the second eight. No new seat or table conflicts found. Some hands still hover above desks. Existing shoe contact at the airport and hair contact at the police desk remain.
- Next I would soften the bright spill on the airport report tray, vary the back rows of mail and give the office meeting table a more local reflection. The bank and café glass can still look hazy from the side.
