New light needed — threads, salon, bank, post-office

# Puerto Colibrí · rooms-es-4 · round two

I used the 50 minutes in the assignment, starting at 08:48 UTC, and the Spanish cinematic rooms at `edb71bce7` fetched from `origin realistic-sample`. The checkout tracks only main by default, so the base here is the requested FETCH_HEAD. I took the older design briefs as background and the hunt papers as the handover instructions. No tomas.md in this checkout.

## Repaired

- **Bank** · At the entrance there was a hole clear through Turnos. Both side polygons of the sloping screen used +Z crossed with +Y, hence a normal of −X. The left was reversed and the right was not. I swapped the reversals in `rooms/office.ts` in `ticketPost`, used only at this bank. The 132 back hits at (-2.48,1.11,4.84) disappeared from `check_room.ts bank`. The next largest group anywhere in the bank has eight.
- **Bank rack** · The marble ended at 23 mm, exactly the front of the oak backing, and the trim crossed the brochures. Two patches behind the lower rows broke up in the desktop view. Set the rack 28 mm forward on the same plinth in `rooms/bank.ts`. Its back starts at 29 mm, just clear of the brass. The shared areas of 3,299 and 563 cm² are both gone in `check_panels.ts bank`.
- **Salon** · From the styling chairs the freestanding mint cabinet was transparent. Its one backing faced the bottles and the planks had no rear faces. In `rooms/salon.ts` I fitted a rear panel up to the underside of the bevel and omitted one concealed rectangle under the cap of the wall unit. No net triangles. Seated and standing rays in `check_room.ts salon` originally saw 44 pieces from behind. With the panel that fell to 35, with the entire 907-hit group gone. I also inset the oak back between the side boards of the wall unit and gave the rear row of bottles another 2 cm of clearance.
- **Salon signs** · The two prints used the same depth and shared a 3.5 cm band. Their frames interlocked by 6.1 cm. Lowered the prices and swatch board together by 10 cm in `rooms/salon.ts` leaving the text and tilework as they were. The upper frames now clear by 3.9 cm. The panel test detects zero joins here, including at the new cabinet bevel. Type check clean.
- **Salon plant** · At the original shelf camera I could still see isolated green tips through the mint panel. The trailing plant grew down inside the case, with 20 triangles crossing its back below the counter height. Turned the two sprays towards opposite sides and pruned to 14 and 16 cm in `rooms/salon.ts`. I built the two plants with the same seeds and checked every vertex. The lowest leaves now sit at 95.25 and 96.31 cm over a 94 cm top, with zero penetrations. This also frees 4,128 desktop triangles.
- **Post office shelves** · Boxes on top of the parcel and letter cubbies sank 31 and 25 mm into their caps. Two pots stood 61 and 47 mm above them. In `rooms/post.ts` I derived the bearing heights from the rows, boards and caps, centred the rightmost carton over the shelf and led the vines over the front. Measured the built oak tops, carton bottoms and clay profiles again. All meet at 2.451 m on the left and 2.465 m on the right.
- **Post office machine** · On phone at the door the heading almost disappeared. The bright cream field filled a self-lit panel at 1.5 times its colour. In `rooms/post.ts` I put the same words in pale ink on deep plum on the heading and prompt. Nominal text contrast went from 5.4 to 13.9 to one before exposure, with the background luminance down from 0.927 to 0.019. No change to the lamp, prices or wording.
- **Threads** · The door trim showed through five shelves and the dressing room had a dark patch visible from the entrance aisle. In `rooms/threads.ts` I kept the shelf's left end, shortened the five bays and header together, inset the back between the end posts and ended the beam against the full-height partition. Its cap ends at 8.785 m on the wall, before the door casing at 8.82. The overlapping oak and lacquer faces and both shared plaster faces are gone in the built geometry. Packed piece count stays 12,721. `tall_things.ts threads` updated just the seven camera boxes in `rooms/tall.json`. Type check clean.

## Second look

- **Bank 8.2/10** · Repeated the two Turnos views plus the rear and opposite side, and checked Infórmese from the same point. Both sides close the case all the way to its support. The ticket now emerges from the slot and there is wood behind all three rows of brochures.
- **Threads 8.0/10** · Repeated both phone eye lines in even light, then checked from 0.25,1.65,-4.25 at the end of the shelves and 3.82,1.65,3 under the corner. The fifth bay has uninterrupted oak behind the folds and the jamb is clear. No shared faces at the partition. All second marks here judge the repair in even light, pending the new bake.

## First walk

I used `room.mjs` with guests and the woman learner. I took “look first” room by room. Each phone set has the walking camera at spawn and on approach, a portrait talk and three 1.65 m views. At Hilos I also used the desktop walking and talk cameras, the reverse view and three desktop details. The first six desktop views alone took ten minutes here. For the other rooms I used the desktop tier for closer inspection without guests or the film pass. Paty has no set approach in plans.json so I chose (-1.9, -0.95).

## Sound on inspection

`npx tsx tools/real/check_ways.ts threads salon bank post-office pharmacy` reported all five OK. The 30 cm radius walker has a way to each conversation and back to the exit with the rooms' extra obstacles in place.

## Before repairs

- **Bank 5.3/10** · Ten views. Clean, legible teller windows and ATM, but the queue machine is hollow on approach. At (-1.4,1.65,4) looking at (-2.7,1,4.9) on phone the ticket looks detached. At (-1.7,1.65,4.65) facing (-2.7,1.13,4.9) on desktop you see the floor under the screen. In the first rows of Infórmese from (-6.45,1.65,0.28) the wood turns black and speckled.
- **Salon 5.8/10** · Ten views. A convincing tiled floor, mirrors and waiting area. From (3.05,1.65,-0.55) facing (3.14,0.76,0.98) the bottles look suspended through the back of their cabinet. The services strip cuts through the brass price frame from (-1,1.65,-2.62) towards (-1,2.38,-5). Desktop 896 × 504, FOV 55°.
- **Post office 6.6/10** · Ten views. Warm and easy to navigate. From spawn the glowing stamp panel is nearly white. In the cubbies from (-4.8,1.65,-2) towards (-5,1.3,-4.9), labels run together on narrow cartons and the boxes on top lose their lower edges in the wood. From (-1.2,1.65,-2.03) towards (-0.5,2,-5.4) the pot hangs over the letters and one parcel overhangs the end.
- **Threads 6.7/10** · Warm light and a good view of Valeria, but a black rectangle on the dressing room wall and a pale striped post through the last bay of shirts. Phone, 768 × 432, FOV 55°, (3.3,1.65,2.4) towards (5.9,1.35,4.4) and (-2,1.65,-2.5) towards (-2,1.3,-5.7). Desktop and phone peaks on the walk were 1,031,426 and 358,987 triangles.
- I measured pairs of overlapping rectangles facing the same way, at the same depth, in the built meshes. At Hilos the fitting-room beam overlaps the end wall by 26 × 42 cm before bevels. The back door's left trim and the oak backing share 1,931 cm². At the salon the two printed boards over the colour chart share 280 cm². At the bank an oak leaflet rack shares 3,862 cm² with the marble wall.
- `check_room.ts` found 907 back hits in the group around the salon shelf and 132 at the bank ticket machine. Nothing hanging by its 3 cm test except 39 pieces at the pharmacy baskets. That test omits the loose base and supports in pharmacy.ts, so I would not use that count alone to change them.

## Outside my part

- Hilos, desktop `--guests --hero=woman` from (5.5,1.65,-1.9) towards (4.3,1.18,-3.6), FOV 55°, hero hidden. A bag with its shadow but no shopper by the shelving. The same shopper is present on the phone looking directly at the shelves. The bag appears in this sample after a talk, so check culling and the sample's saved player position before assuming it happens in play. Valeria's right cuff also appears to cut into the stone on the desktop talk shot. Left people and their belongings alone.
