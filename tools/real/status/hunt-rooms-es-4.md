New light needed — threads, salon, bank, post-office, pharmacy

# Puerto Colibrí · rooms-es-4 · round two

I followed the 50-minute assignment and the early stop over the general round-two clock. I used the Spanish cinematic rooms at `edb71bce7`, fetched from `origin realistic-sample`. The normal fetch here tracks only main. The hunt instructions govern the handover. There was no tomas.md in this checkout.

I used `room.mjs` with guests and the woman learner. I took “look first” room by room. Each phone set has the walking camera at spawn and on approach, a portrait talk and three 1.65 m views. At Hilos I also used the desktop walking and talk cameras, the reverse view and three desktop details. The first six desktop views alone took ten minutes here. For the other rooms I used the desktop tier for closer inspection without guests or the film pass. Paty has no set approach in plans.json so I chose (-1.9, -0.95).

I inspected 12 views at Hilos and 10 in each other room. Phone talks were 414 × 736, walks and details 768 × 432. I returned to the changed spots in even light with `--raw`, principally on phone, also on desktop for the pharmacy case, bin and waiting corner. The second marks are provisional until the new lighting is baked. All room paths below are under `src/game/real/`.

## Bank · 5.3/10 → 8.2/10

Ten views. Clean, legible teller windows and ATM, but the queue machine is hollow on approach. At (-1.4,1.65,4) looking at (-2.7,1,4.9) on phone the ticket looks detached. At (-1.7,1.65,4.65) facing (-2.7,1.13,4.9) on desktop you see the floor under the screen. In the first rows of Infórmese from (-6.45,1.65,0.28) the wood turns black and speckled.

- **Bank** · At the entrance there was a hole clear through Turnos. Both side polygons of the sloping screen used +Z crossed with +Y, hence a normal of −X. The left was reversed and the right was not. I swapped the reversals in `rooms/office.ts` in `ticketPost`, used only at this bank. The 132 back hits at (-2.48,1.11,4.84) disappeared from `check_room.ts bank`. The next largest group anywhere in the bank has eight.
- **Bank rack** · The marble ended at 23 mm, exactly the front of the oak backing, and the trim crossed the brochures. Two patches behind the lower rows broke up in the desktop view. Set the rack 28 mm forward on the same plinth in `rooms/bank.ts`. Its back starts at 29 mm, just clear of the brass. The shared areas of 3,299 and 563 cm² are both gone in `check_panels.ts bank`.
- **Bank and salon pots** · The same saucer allowance left a 12 mm gap under both pots on the bank credenza and the one on the salon towel shelf. Adjusted those local placements and rooted their plants in the soil in `rooms/bank.ts` and `rooms/salon.ts`. Measured clay bottoms now at 0.790, 0.790 and 1.620 m, exactly the marble and oak heights. Kept the shared pot builder unchanged.

**Recheck** · Repeated the two Turnos views plus the rear and opposite side, and checked Infórmese from the same point. Both sides close the case all the way to its support. The ticket now emerges from the slot and there is wood behind all three rows of brochures.

## Pharmacy · 5.7/10 → 7.9/10

Ten views. A convincing green dispensary, but the glass case from (1.1,1.65,0.65) towards (2.5,1,-0.4) exposes hollow packets. At (-1.68,1.65,4.24) facing (-3,1,5.3) the seasonal bin has clashing end panels and boxes through one another. From (3.4,1.65,3.75) towards (6,1.2,4.2) the last chair enters the fig pot.

- **Pharmacy** · Through the glass by Genéricos, packs on the far side had no backs. At the left end the blue boxes looked like upside-down U shapes. `rooms/farmacia.ts` now gives rows seen from both sides rear walls and carries bottle profiles round the back. In `rooms/pharmacy.ts` the case uses those rows, its shelves meet the packs at 0.502 and 0.778 m, and the lid sits above the metal rim at 1.022 m. I used the triangles from unseen undersides of closed drawers below eye level and ended the cabinet back at the drawer section to clear two 225 cm² overlaps. Checked the resulting meshes against the original. Desktop 208,802 to 207,928, phone 120,906 to 119,896 before the bin changes.
- **Pharmacy bin** · At the door, both end boards shared 522 cm² each with the ochre lip. The lowest goods started 2 cm above their shelf. In `rooms/pharmacy-things.ts` I ended the sides and divider under the bin and brought the lower board up to the goods. Three pairs of Miel y Limón boxes overlapped in the bin by 21, 29 and 57 mm. In `rooms/pharmacy.ts` I stacked the upper seven on actual boxes, kept the varied angles and seated the tea too. Projected the built top faces on both pairs of axes and checked vertical intervals. Three collisions became zero. Within 1 mm, all 26 are supported, up from three.
- **Pharmacy carousel** · Walking round the vitamin stand at (3.7,1.5) exposed the inside of cartons through gaps. `check_room.ts` found 22 back hits on 16 painted pieces there. Used the same optional rear panel on its box-shaped packs in `rooms/pharmacy.ts`. Rechecked at (2.4,1.65,2.1) towards (3.7,1,1.5). The violet packs across the shelf now have solid backs. This adds 44 faces here, 28 on phone, covered by the savings on the drawers.
- **Waiting corner** · The edge of the chair was 16 cm from the axis of a 28.6 cm radius stone pot. In `rooms/pharmacy.ts` moved the pot and fig 20 cm farther into the corner, keeping all seats and routes fixed. The same view now shows over 7 cm of clearance between them.

**Recheck** · Repeated glass, offer, seat, baskets and counter views and checked the reverse of the case and the carousel. The purple cartons have solid backs from either end. The ochre lip stays clear and the upper packages rest separately on the lower layer. With the loose basket parts included, the hanging count is zero before and after. The number of pieces seen from behind in the whole room falls from 228 to 187 and both clusters at the carousel drop out of the largest eight.

## Salon · 5.8/10 → 8.1/10

Ten views. A convincing tiled floor, mirrors and waiting area. From (3.05,1.65,-0.55) facing (3.14,0.76,0.98) the bottles look suspended through the back of their cabinet. The services strip cuts through the brass price frame from (-1,1.65,-2.62) towards (-1,2.38,-5). Desktop 896 × 504, FOV 55°.

- **Salon** · From the styling chairs the freestanding mint cabinet was transparent. Its one backing faced the bottles and the planks had no rear faces. In `rooms/salon.ts` I fitted a rear panel up to the underside of the bevel and omitted one concealed rectangle under the cap of the wall unit. No net triangles. Seated and standing rays in `check_room.ts salon` originally saw 44 pieces from behind. With the panel that fell to 35, with the entire 907-hit group gone. I also inset the oak back between the side boards of the wall unit and gave the rear row of bottles another 2 cm of clearance.
- **Salon signs** · The two prints used the same depth and shared a 3.5 cm band. Their frames interlocked by 6.1 cm. Lowered the prices and swatch board together by 10 cm in `rooms/salon.ts` leaving the text and tilework as they were. The upper frames now clear by 3.9 cm. The panel test detects zero joins here, including at the new cabinet bevel. Type check clean.
- **Salon plant** · At the original shelf camera I could still see isolated green tips through the mint panel. The trailing plant grew down inside the case, with 20 triangles crossing its back below the counter height. Turned the two sprays towards opposite sides and pruned to 14 and 16 cm in `rooms/salon.ts`. I built the two plants with the same seeds and checked every vertex. The lowest leaves now sit at 95.25 and 96.31 cm over a 94 cm top, with zero penetrations. This also frees 4,128 desktop triangles.

**Recheck** · Repeated the shelf and signs views twice. The opaque mint back now runs cleanly from base to bevel with no foliage poking through. There is a strip of wall between each of the services, prices and colour swatches. The lettering remains readable on phone.

## Post office · 6.6/10 → 8.0/10

Ten views. Warm and easy to navigate. From spawn the glowing stamp panel is nearly white. In the cubbies from (-4.8,1.65,-2) towards (-5,1.3,-4.9), labels run together on narrow cartons and the boxes on top lose their lower edges in the wood. From (-1.2,1.65,-2.03) towards (-0.5,2,-5.4) the pot hangs over the letters and one parcel overhangs the end.

- **Post office machine** · On phone at the door the heading almost disappeared. The bright cream field filled a self-lit panel at 1.5 times its colour. In `rooms/post.ts` I put the same words in pale ink on deep plum on the heading and prompt. Nominal text contrast went from 5.4 to 13.9 to one before exposure, with the background luminance down from 0.927 to 0.019. No change to the lamp, prices or wording.
- **Post office cart** · At the wire cart beside the entrance two parcels occupied the same space. I projected all four rotated footprints on both pairs of axes and compared vertical spans. The two bottom boxes overlapped 27 mm in plan over 18 cm in height. One floated 14 mm over the filler and the other sank 6 mm. In `rooms/post.ts` I repacked that load alone. Both sit at 486 mm with 22 mm between them and both top parcels clear the neighbouring stack. The separate flatbed by the bench passed the same comparison.
- **Post office shelves** · Boxes on top of the parcel and letter cubbies sank 31 and 25 mm into their caps. Two pots stood 61 and 47 mm above them. In `rooms/post.ts` I derived the bearing heights from the rows, boards and caps, centred the rightmost carton over the shelf and led the vines over the front. Measured the built oak tops, carton bottoms and clay profiles again. All meet at 2.451 m on the left and 2.465 m on the right.
- **Postal labels** · Five narrow boxes had the FRÁGIL mark and address in the very same pixels (0.51 to 2.08 cm²). The 7 cm hand holes extended beyond boxes of 8.48 and 10.80 cm width. In `rooms/postal.ts` the margins and grip widths shrink with the available face and grips sit above labels. The resulting holes end no farther than 46% of box width from the centre. `check_panels.ts post-office` now reports zero shared areas.

**Recheck** · Returned to the entrance and both banks of cubbies, then closed in on the narrow parcels, wire cart and stamp machine. TIMBRES reads across the room at the same exposure, the quantity prompt reads on approach and the thin parcels have distinct stamps and addresses. Pots and boxes meet the oak.

## Threads · 6.7/10 → 8.0/10

Warm light and a good view of Valeria, but a black rectangle on the dressing room wall and a pale striped post through the last bay of shirts. Phone, 768 × 432, FOV 55°, (3.3,1.65,2.4) towards (5.9,1.35,4.4) and (-2,1.65,-2.5) towards (-2,1.3,-5.7). Desktop and phone peaks on the walk were 1,031,426 and 358,987 triangles.

- **Threads** · The door trim showed through five shelves and the dressing room had a dark patch visible from the entrance aisle. The door trim shared 1,931 cm² with the oak and the beam overlapped the wall by 26 × 42 cm before bevels. In `rooms/threads.ts` I kept the shelf's left end, shortened the five bays and header together, inset the back between the end posts and ended the beam against the full-height partition. Its cap ends at 8.785 m on the wall, before the door casing at 8.82. The overlapping oak and lacquer faces and both shared plaster faces are gone in the built geometry. Packed piece count stays 12,721. `tall_things.ts threads` updated just the seven camera boxes in `rooms/tall.json`. Type check clean.

**Recheck** · Repeated both phone eye lines in even light, then checked from 0.25,1.65,-4.25 at the end of the shelves and 3.82,1.65,3 under the corner. The fifth bay has uninterrupted oak behind the folds and the jamb is clear. No shared faces at the partition.

## Left for others

- Hilos, desktop `--guests --hero=woman` from (5.5,1.65,-1.9) towards (4.3,1.18,-3.6), FOV 55°, hero hidden. A bag with its shadow but no shopper by the shelving. The same shopper is present on the phone looking directly at the shelves. The bag appears in this sample after a talk, so check culling and the sample's saved player position before assuming it happens in play. Valeria's right cuff also appears to cut into the stone on the desktop talk shot. Left people and their belongings alone.
- In portrait phone talks at two seconds with guests and the woman learner, a striped blue band crosses Héctor’s neck at the pharmacy. Similar flat blue patches reach the chin above the bank teller’s tie and across Gloria’s neckline at the post office. These are character or clothing issues, outside the room assignment.

## Checked and sound

The pharmacy basket stack looked supported. The ordinary `check_room.ts` test flags 39 hanging pieces because it omits loose supports. Including those pieces in a scratch copy yielded zero hanging pieces before and after the other repairs. I kept the first-round supports. I also left conversation positions, doors, counters, seats and routes untouched.

`npx tsx tools/real/check_ways.ts threads salon bank post-office pharmacy` reported all five OK. The 30 cm radius walker has a way to each conversation and back to the exit with the rooms' extra obstacles in place.

I left `npx tsx tools/real/check_panels.ts threads salon bank post-office pharmacy`. It measures same-facing, coplanar, upright rectangles aligned with the walls in the actual room mesh. It reports shared areas of 200 cm² or more, down to 0.25 cm² for pairs of printed labels. It skips transparent sheets, luminous elements and the backs against masonry. All five now give zero joins to inspect. It tests for flicker on flat surfaces. Rotated parcels needed a separate check.

`tall_things.ts` with `--check` found the camera bounds up to date for all five. `tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no output.

Compared the generated meshes including loose pieces after packing and detail selection, with phone thinning on the phone tier. The bank, post office and Hilos have unchanged triangle counts. The salon went from 222,038 to 217,910 desktop and 129,554 to 127,490 phone. The pharmacy went from 208,802 to 208,068 desktop and 120,906 to 120,004 phone. Estimated download change is +307 bytes for the affected modules minified and gzipped individually with the camera JSON, before new lighting. No new assets, shader or resolution changes.
