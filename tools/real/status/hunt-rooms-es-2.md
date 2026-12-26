New light needed — the-pier, trattoria.

# Puerto Colibrí · rooms-es-2

## First viewing and measurements

| Room | Before / 10 | What gives it away |
| --- | ---: | --- |
| the-pier | 5.9 | Four feelers break through the front glass, the sea looks like a lawn with stripes behind Santiago and the thatch runs across the slope. |
| market | 7.0 | At the first step, “MERCADO MUNICIPAL” loses its last letter against the green post, the sign for the spices hangs over bananas and the tile flowers split at the junctions. |
| trattoria | 7.2 | Floating flecks of plaster at the threshold and in the host’s pot niche catch the eye on the way out. |
| sunny-cup | 7.3 | The phone view at the entrance exceeds budget. Over the barista’s shoulder, the blender lids appear to hover and some dishes really do. |

- **El Muelle.** Checked 11 views. Phone at spawn, door, tiled front (−0.6, 5.43), sea (−4, −4.5), Santiago and roof. Computer at the name, ice (−0.65, 4.98), west bay (−7.9, 0.45), kitchen and chef. All four lobster antennae project past the glass by 7.2, 20.2, 16.7 and 6.7 cm in the close shots and cross the price cards. `marisco.ts` bends them straight out of the case. The teal front has very dark gaps and little of the glaze that reads well behind the chef. On one of 198 tiles the random tilt actually sinks a corner 0.18 mm into the bed.
- **View from the pier.** In both bays and over Santiago’s shoulder there are evenly spaced bands of foam, sand and grass directly below the restaurant. The shader in `park.ts` includes the whole beach. The fringe of palms looks layered, but the straw on the slopes looks like a horizontal zip. The raised green lamps clear the lettering from both entrances.
- **Market.** Checked 11 views. Phone at spawn, juice approach (1.8, 5.6), Licha's beam (−3.1, 5.3), the pineapple crate (1.15, 2.2), the T in the floor (2.52, 4.65) and talking to Licha. Computer at the door (0, 6.65), hanging bananas, price cards, juice counter and back along the stall from the centre aisle. In the first walking picture the green column lands on the L. The new `npx tsx tools/real/room_signs.ts` finds 3 of 93 rays to the name hitting steel from behind the right shoulder and 3 hitting oak from the centre at spawn. All four smaller hanging boards, including El Muelle, have 0 hits from each of four entrance positions. This checks fixed obstructions, not clipping at the edge of a camera frame.
- **Directions.** In `rooms/market.ts`, Chiles y Especias is centred at (−4.08, 2.27) above bananas at (−4.05, 2.12). The actual spices at (−9, 0.4) are 5.26 m away. The whole name reads when facing it, but a learner would go to the wrong stall. The first letters are also out of frame at the door.
- **Floor.** The clay edging in `241421d33` works. Inside the border, the T crop shows two broken rows of stars. Each of four rectangles restarts the same 20 cm pattern at its own corner. At x = 2.2, z = 2.7 the cross aisle is 8.7 m across and 1.05 m up its texture while the stem is at (0, 0).
- **Trattoria.** The 3 cm support check found 21 disconnected pieces. Five small plaster patches fall in the open doorway at z = 7 and another in the pot niche at x = −9. A seventh overlaps the lower edge of the niche in the host crop. The rest of the 21 are leaves beyond the back wall. I checked ten views including the entrance, host and her menu, both halves of the dining room, pass, drinks, two conversations and the return to the street. The two calls to `chips` in `rooms/trattoria.ts` span the openings.
- **La Ceiba.** Checked 10 views. Phone at spawn, the chalkboards, sacks by the fridge, mural tables and barista. Computer at the door, pastry glass, karaoke corner, looking out past the laptop and the till. The walking camera draws 517,845 triangles with the woman and guests. The cooler alone hides 5,352 behind its front row. On phone `cafe.ts` removes the middle three bowls on the worktop and two plates in every three on the shelf. Top bowls start 12 cm up over the 2.8 cm base ones. In the barista crop, there is a gap of about 14 pixels of almost invisible glass between lids and juice. The blender uses window glass in `machines.ts` despite its curved sides. This also applies at the juice stall.

## Repairs and repeat checks

- **Seafood case.** In `rooms/marisco.ts` I turned the four long feelers back along the sides of each lobster. Their closest point now lies 37 mm inside the inclined pane and 19.8 mm behind the backs of the name cards. I sampled the bend at five points to stay within the phone budget. A first, six-point version had kept 48 extra triangles on phones. The fixed light layout still packs identically. The updated `room_signs.ts` check measures every shell vertex against the actual pane.
- **New light.** El Muelle has the new curves and corrected tile tilt. La Cocina de Lucía has the plaster moved onto the wall. These two need light in the integration pass. The baker skips the `pic-lit` face of the market name and the other changes there affect only the pictures, surfaces and texture coordinates. La Ceiba keeps every piece at its exact place in the light map.

## Outside the room work

- PC, La Cocina de Lucía, `rear` at (3.3, 1.65, −2.1) towards (6, 1.58, −4). By the three aguas frescas the phone, bag and shoe shadows show with no body. The phone-tier view `right` shows the woman there. This is Sophie at (7, −5.72) with `do: "phone", also: "bag"`. In `out` at (−0.6, 1.65, −2) the waiter’s white shirt also has a patchwork back with stripes at the shoulders. Worth checking in the people pass. I left the people alone.

## What already works

- The market's green post no longer cuts Jugos y Licuados from the door or juice approach. Both the beam and garlic clear Chiles y Especias. Seven leaning pineapples and two on their sides, dry tips and varied colour on the bananas. The price and unit on the banana tag and the separate onion and lime cards read at the stall. The heads of garlic still look like beads close up.
- La Cocina de Lucía’s name and main menu read from the door. The cook, oven, waters, price board and bathroom are all there. Close to the pass at (0, −2.4) the nearest shade covers part of the name. A step either way clears it.
- La Ceiba’s register adds up to $135, the pastry case, QR stand, card terminal, stage, sunlit mural and the barista’s fingers around the cup hold up close. The crossed-out price on the easel is part of the drawing.
- `check_ways.ts` passed for all four rooms. `check_room.ts` found no disconnected fixed pieces in market, the-pier or sunny-cup. Back-face reports include the pineapple crowns, which already draw both sides in `rooms/produce.ts`.

## Reading and method

I used the 50 minutes in the assignment, the four Spanish interiors only and the fetched `origin/realistic-sample` at `edb71bce7`. I took the film notes as starting points to verify after the first round in `hunt-es-r6.md` and `hunt-signs-es.md` and the subsequent light maps. No `tomas.md` in this revision. I used the hunt handover instructions in place of the older general sharing instructions.

Spanish sample server on 5211, `room.mjs --guests --hero=woman`, walking camera at spawn, talking camera with the named speaker, other eyes at 1.65 m. Phone 720 × 405, computer 1120 × 630. The score for a room takes both tiers into account.
