no new light

# Flicker, second round

## Result

The red returns at the Palacio stand still in both phone views. The largest visible swaps I saw elsewhere were plaster covering the paving at Abarrotes and a ceiling cutting across the car rental bay. The shared sill repair also cleared the crawling line along shopfronts. The final `--check` run found **zero visible pairs over 1 cm²** at the sampled viewpoints in either game, with an empty list of permitted contacts.

| Build | Outdoor triangles tested | Room triangles tested | Rooms checked | Pairs left |
|---|---:|---:|---:|---:|
| Puerto Colibrí | 3,963,760 | 6,006,181 | 26 | 0 |
| Maple Harbor | 2,228,540 | 5,174,841 | 26 | 0 |

These are inputs to the finder, including detail, painted sheets, shadow footprints and sampled poses. Each outdoor run joined all five districts, the west and the far country. The phone renders only a subset. See [phone pictures](#phone-pictures) for the twenty highest ranked pairs and [limits](#limits-and-other-findings) for coverage.

## Repairs

Paths are relative to `src/game/real/`. The prefix `en/` means `src/editions/en/game/real/`. Counts within repairs come from the scans at that stage. Later runs expanded the search, so those counts should not be added together.

- **Palacio Municipal, Puerto Colibrí.** Walking past the arcade made a rust-red stripe flash on the cream sides of the piers. The front originally stood 5 mm proud and now stands 10 mm proud for distance viewing. It was the six ends of the plinth that shared 48 × 800 mm each with the lining of an arch, from local z −13 to +35 mm. In `src/game/real/street.ts` (`facade`) the back edge of each such return now turns 10 mm into the wall. This also covers doors with raised surrounds. The front seam, the untrimmed openings, triangle count and light rectangles stay put.
- Replayed `tools/real/town_at.mjs --phone --size=540x304` on 799e83f93, after the first edit and after all repairs. At 26° from (85.55,1.52,46.6) towards (87.36,.58,49) and 25° from (89.67,1.43,46.73) towards (88.64,.58,49.12), move the camera +1 cm in x and keep the target fixed. In the 36 × 120 crop at (260,88), pixels above 10% grey in the absolute difference went from **115 and 629 to 0 and 0**. The same finder on the unmodified game found 15 triangle pairs at the six plinth ends (x 84.65, 87.35, 88.65, 91.35, 92.65, 95.35 m). Their total overlap was 0.2304 m². On the repair all 15 are gone and both red streaks disappeared. The final replay after adjusting the mouldings again gave 0 and 0. The initial repair kept the same counts of drawn triangles in the corresponding shots. Packed all five Spanish districts and 26 rooms before and after, identical hashes of triangle counts and packed rectangles in every one.

- **Window sills.** From beside the shops a line crawled along the sill under the window. The plaster reveal ended on its top face. Raised the sill and its drip together by 4 mm (8 mm over arcade paving) in `street.ts`, dropped two hotel vents 8 mm in `town/west.ts`. The first trial at 8 mm everywhere came too close to a steel grille. At 4 mm the 575 sill/lining and eight hotel grille pairs are gone without new ones.

- **Las Palmas.** The 1 cm move looking down into Abarrotes swapped a broad triangle of cream plaster for paving and ran a white stripe through the upper step. At the arcade the sill now stands 8 mm above the lining, the tiles 4 mm above it, and the step 8 mm below it (`town/south.ts`). All 15 pairs between those four parts disappeared.

- **Car rental.** At (80.02,3.15,.64) a patch of the bay ceiling changed shade even looking straight up. One overlapping triangle pair alone covered 0.89 m². Lowered the ceiling 8 mm in `town/east.ts`. Rescanned all five Spanish districts for these three changes. 599 pairs removed, zero introduced, same packed light and same 1,967,806 input triangles.

- **Maple houses.** The outside ends of the green shutters shared the last 9 mm with their mouldings. Set the louvred panel back 9 mm to meet the moulding. All 1,763 louver/trim hits in the expanded English scan disappeared. (`en/maple/house.ts`)

- **Maple shops.** Looking up under the canopy showed a metal line across the timber soffit. Dropped the lip 8 mm. Removed 12 pairs. (`en/maple/s1-shops.ts`)

- **Yard walls.** The strip along the wall ran through the faces of the piers. Inset the coping by 6 mm each side. The three street changes removed 1,805 pairs in English with zero new ones. Light rectangles unchanged in all ten districts. (`town/lived.ts`)

- **Station kiosk.** Casings on both sides shared the back plane and top of the green board. Seated them 8 mm farther back and down into the counter. Removed six pairs in each station. (`en/rooms/station.ts`, `rooms/station.ts`)

- **Trattorias.** Looking up at the pass, the beam and plaster competed across its underside. Dropped the beam 8 mm. Three pairs removed in each room. The station and trattoria packs match their originals in both games. (`en/rooms/trattoria.ts`, `rooms/trattoria.ts`)

- **Maple apartment.** Looking towards the bathroom from (6.18,1.65,−.15), the end grain and plaster occupied the same 14 cm wide strip for the full height of the wall. Brought the beadboard out 6 mm in `palmas.ts`. Four pairs gone.

- **Office partitions.** The glass terminated in the plane of the end of the next post at a corner. Moved the pane 6 mm within the channel in `rooms/work.ts`. Both offices lost the line at z −1.8.

- **Maple office.** The kitchen sign had two colours sharing the reverse. Brought the blue backing out 6 mm in `linea.ts`. Between the partitions and sign the offices lost 16 pairs.

- **Bank, Puerto Colibrí.** The rack was flush with the marble at x −7.977, down through the brochures. Brought the whole rack forward 8 mm in `bank.ts`. Five pairs gone.

- **Bank, Maple Harbor.** The underside of the beam met the patterned ceiling at 4.32 m. Dropped the beam 8 mm in `bank.ts`, removing three pairs.

- **Shelf ends.** The dark back and the pale uprights met at one end plane at the clothes shop, the two souvenir counters and both town halls. Inset the backs 6 mm each end in `threads.ts` and `visitor.ts`, also pulled the first clear of the wall moulding. In `townhall.ts` moved the posts out 6 mm instead to keep the packed width. Removed 25 pairs. No hits left in either clothes shop.

- **Pharmacies.** Seen from above the top glass ran through the metal rails. Set it 6 mm above the rails in both `pharmacy.ts` files. Removed 24 pairs.

- **Sproutly.** At the ends of the benches the cream ends of a board could replace the dark steel of a leg. Hid 6 mm of the board inside each leg in `sproutly.ts`. Removed 16 pairs.

- **Post office, Puerto Colibrí.** The lower 10 cm of one sheet overlapped the upper strip of the next in `post.ts`. Transparent space accounts for much of the overlap, so a change of letter colour was not conspicuous in the pictures. Gave the upper line 6 mm clearance. Three pairs removed. These nine repairs introduced zero new pairs in the room scans. Compared the packed rectangles and vertex index counts with the originals for the affected rooms, all unchanged.

- **Tacos El Güero.** The top of the wooden sign shared the chrome edge of the worktop on the street side. Pulled the board 8 mm forward in `town/south.ts`. Four pairs removed and the five light packs match.

- **Castillo, both editions.** Walking towards the foot of the stairs, 17 courses on each side were all cut flat on the same sloping lid. Of 31,970 initially flagged pairs, 4,177 still had a view from outside the collision walls. `west/stone.ts` now supplies the original height to `west/castillo.ts`. The cut keeps those courses in order in a strip ±5 mm under the existing cap. The first attempt changed two packed widths and was discarded. Final ruins pack (3,305 pieces) exactly matches 799e83f93. No remaining stone hits.

- **Mirador.** At the corners of the deck the ends of the handrails shared a top and the posts grazed the face of the beams. Raised the cross rail 4 mm and tucked the posts in 8 mm in `west/ends.ts`. All 32 hits removed. Rescanned with the town and far country joined in each edition. No remaining west hits.

- **Crossing near (75,−48).** The final triangle of the kerb ramp lay flat through part of a paving slab in both towns. Let the outer edge fall 4 mm at each end of the run in `town/ground.ts`. Both hits gone.

- **Market stalls.** The flecked ends of the slats coincided exactly with the side boards of the fruit crates. The fronts also skimmed the stands by 1 mm. In `town/buildings.ts` inset the slat ends by 5 mm and moved the boards below them back 8 mm. Removed 965 pairs in Spanish and 19 in English.

- **Bollards.** At a distance the rings around the posts were only 1.45 mm from the steel. Set their radius to 80 mm, 5 mm clear in `town/lived.ts`, just under the packing threshold. 251 Spanish and 226 English hits gone.

- **Shelter.** Green, yellow and black surfaces on the same six posts competed at a distance. In `town/south.ts` set their radii to 58, 67.5 and 70.5 mm. The last bands are drawn only up to 60 m. All 900 pairs removed.

- **Lighthouse landing.** The rocks were 4 mm off the underlying block in `town/faro.ts`, less than a depth step across the water. Now 8 mm. Removed 199 pairs in each town.

- **Street vendors.** Same chrome edge as the taco cart on the smaller carts. Brought these boards forward by 8 mm in `town/props.ts`. Nine more pairs gone. Repacked all ten districts after these six changes and the vent trial, identical to the originals.

- **Produce crates.** The top edges of all four slats overlapped at each corner. Lowered the two side boards 4 mm in `rooms/produce.ts`. Removed 285 pairs in Spanish and 108 in English.

- **Market textiles.** The last four computer-only stacks used the first four positions verbatim. Offset those folds by 4, 6 and 8 mm along the three axes in `market.ts`. Removed 177 pairs, including the edge seen at (10.65,1.64,−3.75).

- **Maple library.** The printed spines covered both jacket edges in their own plane. Moved them out 4 mm in `biblioteca.ts`. All 293 pairs gone.

- **Maple apartment entrance.** The lacquer header and plaster both ended at 2.85 m. Lowered the header 6 mm in `palmas.ts`. Removed 96 pairs.

- **Plastic crates.** Their top rim ran 4 mm down the sides. Raised it to sit on the sides in `details.ts`. Removed the shared contact in both games including all remaining pairs in the Maple trattoria.

- **Planters.** The inner lining repeated the inside of the rim. Dropped it 12 mm in `home.ts`. Both offices lost the remaining planter hits.

- **Cafés.** Seven sugar packets were sharing four places. Slid the last three 8 mm in `cafe.ts`. Removed 24 pairs each.

- **Station ceiling.** The wood and plaster overlapped along the length of the hall. Lowered the thin oak strip 6 mm in `station.ts`. Removed 16 pairs.

- **Pharmacy cabinets.** The end of the coloured band was flush with the case. Moved the ends 5 mm out in `pharmacy-things.ts`. The two shop scans lost a further 13 and 13 pairs respectively.

- **Maple pool hall.** The verticals of the panelling ended exactly on the rail ends. Inset the end stiles 6 mm in `r-pool-hall.ts` to keep the original light rectangles. The room now scans clean.

- **Airport counters.** A dark case came through the ends of the vertical battens. Moved it 6 mm into the stand in `airport.ts` and brought the Spanish shelves 6 mm off the upright faces. No further contact at those seams.

- **Airport bottle labels.** The gap of 0.398 mm was too small across the concourse. Set the wraps at 4.5 mm in both `goods.ts` files and kept the printed width on the old circumference including the scale of the display. Removed 130 label hits. Rechecked the affected markets, salons and airports, restoring every light rectangle after a trial missed scaled copies in Maple Harbor.

- **Air conditioners.** The dark openings, full grilles, cabinet seams and backing board in `town/fittings.ts` accounted for over 3,600 hits. Set the vents and seams 5.5 mm out, moved the fan assemblies 5–9 mm, recessed the wood backing by 8 mm. The first adjustment lined two fine wires up with a neighbouring grille. The extra 4 mm on the double fans cleared them.

- **Gas cylinders.** The painted bands were 2.45 mm from the cylinder. Set the bands out 4 mm in `town/lived.ts`, removing the long-range hits in both games.

- **Cold drinks.** At the fridge, also seen after the shelter fix, the coloured wraps skimmed the glass. In `town/inside.ts` inset the glass 4 mm, brought out the wrap 5 mm and moved its printed detail with it. All 123 wrap hits cleared.

- **Maple clocks.** The painted strokes of Roman numerals shared a depth value with the dial at a distance. In `s4-masonry.ts` adjusted for the radius of each clock to bring the numbers forward by 6 mm on every copy. The first local adjustment missed the smaller clocks. All 525 initial hits now gone.

- **Maple displays.** Bands and tags sat almost flat on glass and cloth in `town/beach.ts`, `maple/display.ts` and `s4-apartments.ts`. Moved wraps out 4 mm and tags 6 mm. Cleared 788 beach, 629 display and 306 apartment hits.

- **Pier and boatyard.** Repeated bands had a 1.9 mm gap. Increased the radius by 6 mm in `s2-pier.ts` and `s4-boatyard.ts`. Removed 254 pairs.

- **Brightline.** At street level the reveals skimmed the brickwork by 3 mm and the door uprights skimmed the mullions by 6 mm. Moved the reveals 6 mm and widened the steel by 4 mm on each side in `s6-brightline.ts`. Rescanned both towns. The last street batch brought the counts from 879 to 693 Spanish and 3,558 to 665 English. Light packs identical across all ten districts.

- **Rental office.** Staggered the vertical ends by 4 mm up and 6 mm out and back. The Spanish room went from 18 pairs to zero. (`rooms/rental.ts`)

- **Clinic.** Dropped the rim and light fittings 4–6 mm, inset the overlapping grid edge and gave the streaks on the wall three depths. The 30 Spanish and eight English hits disappeared. (`rooms/clinic-things.ts`, `rooms/clinic.ts`)

- **Market.** Closed 12 Spanish shelf post overlaps by seating the posts 6 mm deeper. Six other pairs were cleared in the subsequent market stall repair. (`rooms/market.ts`)

- **Office.** Staggered the Spanish workstation slips in four 4 mm steps. Twelve pairs gone. (`rooms/linea.ts`)

- **Wall wear.** Three raises, 4 mm apart, for the repeating chips. The gas station, pool hall, post office and trattoria together lost 11 more pairs. (`rooms/house.ts`)

- **Pharmacy.** Lowered backs 6 mm and brought the edges and labels forward together 4 mm. Cleared 22 Spanish and six English pairs. (`rooms/pharmacy-things.ts`)

- **Museum.** Dropped the miniature steps 4 mm. Ten fewer Spanish pairs. (`rooms/museum.ts`)

- **Visitor centre.** Lawns of five shades shared a plane on the relief map. Used the model scale here, 0.2 mm steps within the 1.5 mm under the roads. Raising them through the roads in a first trial introduced 12 pairs, now gone. Cleared 42 pairs. Across these room changes checked the 12 affected rooms in both editions, identical triangle counts and packed rectangles. (`rooms/visitor.ts`)

- **Both bus fleets.** The black arch was exactly on the enamel. Brought the whole wheel including its lip out 11 mm. Cleared 28 hits per town. (`en/town/props.ts`, `town/props.ts`)

- **Fruit crates.** The end grain and sloping side shared a 6 mm strip at every corner. Trimmed the ends by 6 mm each side. Moving the boards lengthways instead had brought them too close to the fruit stand. (`town/lived.ts`)

- **Usted está aquí.** Recessed the board 8 mm and moved the printed blocks and pin together 4 mm forward. No more map hits. (`town/west.ts`)

- **Seen through the window.** Brought bottle labels and the steel shelf tickets forward 10 mm. Removed 32 and 18 Spanish street pairs. (`town/inside.ts`)

- **East.** Moved the paired fuel pump screens out another 6 mm from their dark backing. Eighteen fewer hits. (`town/east.ts`)

- **Beach crates.** Recessed corner posts 9 mm along each rail. Removed 26 Spanish and 19 English pairs with a 1 mm clearance at distance. (`en/town/beach.ts`, `town/beach.ts`)

- **Plastic crate handholds and utility meters.** Increased clearance by 6–8 mm at the shared makers. Cleared all 44 grip contacts across the towns and 44 Spanish meter faces. (`town/things.ts`)

- **Maple eaves.** Shifted the mouldings in 8 mm and stepped perpendicular returns 8 mm down. Moving only the returns left coplanar end grain. All 77 cornice hits cleared. (`en/maple/house.ts`)

- **Maple beach chairs.** Stepped the feet and rear supports 12 mm out along the arms, with the recliner runners 4 mm in. The long edges, arms and legs no longer coincide. The end contacts visible at a distance were resolved in the second beach chair repair below. (`en/maple/s2-sand.ts`)

- **Maple air conditioners.** Moved the vent sheets from 2 mm to 7 mm outside the steel, beyond the depth step at their 60 m range. (`en/town/fittings.ts`)

- **Maple rental.** Narrowed the coloured strips 5 mm each side and shifted their white rules 10 mm forward. Removed 25 rule hits. (`en/maple/s3-rental.ts`)

- **Grocer.** Raised the shelf edge and tickets together 6 mm and pulled the tickets 10 mm out. Separated the scattered clay pieces by 4 mm steps. (`town/south.ts`)

- **Plinths at long range.** Kept the bevel shoulders and reveal exactly where they are and set the wide trim face back 5 mm. There is now 10 mm to the plinth. Moving the shoulders too changed 44 packed rectangles in a trial. Verified identical packing in all ten districts with the face-only change. (`street.ts`)

- **Food truck.** Moved the steel panel 10 mm sideways, clear of the chrome. Both contacts at eye level disappeared. (`en/maple/s1-truck.ts`)

- **Maple rental bay.** Staggered the jamb edges 8 mm from the granite and inner trim. Cleared all seven contacts. (`en/maple/s3-rental.ts`)

- **Maple lobby.** Ended the boards where their caps start, 9 mm lower. Twelve fewer contacts. (`en/maple/s8-lobby.ts`)

- **Town Maps.** Stepped the side plinths down 4 mm where differently lit caps overlapped on the corner. Both hits gone. A test on every house had changed three unrelated light rectangles, so this is local. (`en/maple/north.ts`)

- **Maple window units.** Lowered the insert lip by 6 mm where it overlapped the lid. Both hits gone. (`en/town/fittings.ts`)

- **Overhead wires and paving.** Moved steel mounts 10 mm clear of the stonework. Dropped the transverse run of edging stones 4 mm. Cleared 22 pairs across both games. (`en/town/props.ts`, `town/props.ts`)

- **Spanish fittings.** Inset pipe straps 9 mm, set the angle irons on the upright face and shortened the timber backing by 5 mm each end. Fourteen fewer fitting contacts. (`town/fittings.ts`)

- **Meter bank.** Moved the board 8 mm into the wall. Five pairs gone. (`town/things.ts`)

- **East counter.** Lowered the timber slab 6 mm. Cleared three contacts underneath. (`town/east.ts`)

- **Beach wall.** Carried the timber base 6 mm beyond each end. Six hits gone here. The three at long range were cleared by insetting the plaster in the later beach repair. (`town/beach.ts`)

- **Far roads.** Road surfaces step by 4 mm. The yellow dash at 12 mm coincided with the third crossing road near (215,76). At 18 mm the ten contacts are gone. Checked both editions. (`far/ground.ts`)

- **Maple far country.** At the edge of town the painted planks shared the lintel plane and were within 1.5 mm of the jambs. Moved the sides 8 mm and lintel 6 mm, inset the band ends by 6 mm and pulled the band forward. The separate English country run dropped from 73 hits to five including the dash fix. Spanish country stayed clear. (`en/far/houses.ts`)

- **Lighthouse.** Set the backing 6 mm deeper. The glazing bars stand 5 and 7.22 mm farther out. Found a depth where all four rotated half-metre bars retain their original baked rectangle rounding. Removed 25 pairs. (`town/faro.ts`)

- **No. 31 and Terminal de Autobuses.** The adjoining fronts met at x=28 with a 44 mm overlap. Stepped the station shell back 10 mm and added a side height to `shell` so differently lit caps can meet 4 mm apart. Also inset the grocer’s shelf edges at the ends and revised the order of the scattered clay pieces. Rescanned the five town districts together for each edition. That left 118 Spanish and 253 English near contacts, all cleared in the later passes below. All ten packs match. (`town/parts.ts`, `town/south.ts`)

- **La Cocina de Lucía.** Pulled the lower text forward 6 mm where two sheets of lettering overlapped. Cleared the remaining 1,136 cm² hit and its neighbour. (`rooms/trattoria.ts`)

- **Posted papers.** Separated the sheets and the tape holding them by 4 mm per column in `details.ts`. Cleared the last picture overlaps in the visitor centres.

- **Visitor centres.** Gave the upper rail 5 mm of overhang per side, clearing the four wood contacts in each room. (`en/rooms/visitor.ts`, `rooms/visitor.ts`)

- **Airport.** Inset glass sides and table legs 6 mm, stopped signposts at the board and dropped lamp strips 6 mm. In Spanish stepped the overlapping tail feathers of suspended birds. In English staggered apron paint by 4 mm. The first pass removed 24 Spanish and 28 English hits. (`en/rooms/airport.ts`, `rooms/airport.ts`)

- **Airport jambs.** The inset bead was 1 mm off the lacquered jamb. Moved its edge 4 mm. Cleared two pairs in each game. (`rooms/parts.ts`)

- **Clipboards.** Raised the paper stack 4 mm above the board. Cleared the final 312 cm² airport overlap and the corresponding ones in both museums. (`rooms/halls.ts`)

- **Bank floor.** The two halves of adjacent compass points overlapped at the centre. Stepped one colour 0.4 mm within the inlay’s existing 0.8 mm layers to keep it under the brass centre. Cleared nine hits across both floors. (`en/rooms/bank.ts`, `rooms/bank.ts`)

- **Café.** Lowered the edge strip by 4 mm so the brass moulding covers it. Removed the last three pairs on each side. (`en/rooms/cafe.ts`, `rooms/cafe.ts`)

- **Salons.** Inset both sides of the backing 6 mm. The Spanish list of services overlapped the prices below it. Brought the whole upper sign out 10 mm. Both rooms clear. (`en/rooms/salon.ts`, `rooms/salon.ts`)

- **Office.** Ended the illuminated strips 5 mm inside each end cap and set the high glass 6 mm behind its post. Five fewer pairs per edition. (`en/rooms/linea.ts`, `rooms/linea.ts`)

- **Museum model.** Moved the two miniature side walls by 6 mm. Last two clay edges clear. (`rooms/museum.ts`)

- **Station.** Moved the display 6 mm off the bracket in `rooms/station.ts`. Six contacts at counter height cleared.

- **Market stall.** Shifted the rows of alegrías 6 mm inside the wooden tray. Six fewer pairs. (`rooms/puestos.ts`)

- **Pharmacy stock.** Layered the fallen packs, inset the tray bottoms and sides, and reduced the largest turns of rectangular packages on crowded shelves. At the English display lowered the brass seats and strip light and gave the coloured trim 6 mm at each end. All 27 remaining pairs cleared. (`en/rooms/pharmacy.ts`, `rooms/farmacia.ts`, `rooms/pharmacy-things.ts`, `rooms/pharmacy.ts`)

- **Gas stations.** Offset the steel counter 6 mm along each axis on the worktop. Stepped the wall rails 6 mm back from the door. Widening the top or shortening all the rails had changed packing. These moves kept the original widths. Both clear. (`en/rooms/tienda.ts`, `rooms/tienda.ts`)

- **Maple homes.** Lifted the overlapping pieces on the workbench by 8 and 10 mm. Gave the metal fitting in the apartments 6 mm of relief. Cleared eight pairs. (`en/maple/r-apartments.ts`, `en/maple/r-dans-house.ts`)

- **Palmas.** Stacked the keys at 4 mm intervals, their actual thickness. The overlap on the table is gone. (`rooms/palmas.ts`)

- **Gyms.** Stepped the paint marks by 4 mm so overlapping strokes stay in order. One pair gone per edition. (`en/rooms/gimnasio.ts`, `rooms/gimnasio.ts`)

- **Sproutly.** Brought the shelf ends 6 mm inside their uprights. Cleared both pairs in each shop. (`en/rooms/sproutly.ts`, `rooms/sproutly.ts`)

- **Pool hall.** Stepped the hanging pictures 4 mm apart. The brass and wood frames no longer share a plane. (`rooms/house.ts`)

- **Post office.** Moved the small labels 4 mm clear of the other stickers, removing the last three hits. (`rooms/postal.ts`)

- **Town hall rooms.** Stepped the low panelling under the windows 6 mm out and one archive box up 4 mm. Both rooms clear. For this room pass checked packed rectangles first in 13 rooms per game, then in the 12 with follow-ups, then again at both gas stations, pharmacies and town halls. The final packs matched the originals. (`rooms/townhall.ts`)

- **Maple far houses.** The corner boards on one return overlapped the neighbouring siding at (−37.46,101.50). Moved them 10 mm in from the corner. Three hits gone. (`en/far/houses.ts`)

- **Maple pasture.** The 12 mm bevel plus up to 26 mm of random depth exceeded the 20 mm setback per course. Kept the rear edge unchanged and limited front variation to 4 mm (11 mm maximum move). The English far scan now returns zero. (`en/maple/s5-hills.ts`)

- **Brightline windows.** Pulled the horizontal bar 5 mm forward. Removed 55 more hits at 7.04 mm, at the edge of the viewing range. (`en/maple/s6-brightline.ts`)

- **Terminal.** Set the little aeroplane 8 mm farther out. All 20 metal and cream contacts gone. (`en/maple/s3-terminal.ts`)

- **Glazing.** Increased the dark bead’s projection by 6 mm. Set the frame edges 6 mm back where they meet granite. Both groups clear. (`en/maple/s3-glass.ts`)

- **Maple doors.** Brought casings and beads out 6 mm, clearing the foot of the wall. (`en/maple/house.ts`)

- **Bank front.** Added 8 mm of relief at the steel fitting. Four pairs gone. (`en/maple/bank.ts`)

- **Square.** Increased the metal lip’s projection by 8 mm around the polygonal rim. Cleared 13 pairs. (`en/town/square.ts`)

- **Maple map and door.** Moved the coloured rectangles and pin 4 mm together. The service frame now stands 8 mm outside the granite and 9 mm behind the door face. Both groups cleared. (`en/town/west.ts`)

- **Maple shelter.** Widened the arm rests 6 mm on each side so they clear the tubular supports. Four pairs gone. (`en/street.ts`)

- **Maple street.** Moved the red octagon and lettering forward together 6 mm and cleared the lower edge of the metal hood. Ten pairs gone. (`en/maple/street.ts`)

- **Truck.** Brought the seal strips out 6 mm. The four remaining 5.5 mm contacts disappeared. (`en/maple/s1-truck.ts`)

- **Maple fuel station.** Ended the plinth 11 mm lower where the steel skirt begins. Three more contacts cleared. (`en/maple/s3-gas.ts`)

- **Maple rental books.** Ended the 1 mm overlap at the side of the coloured covers by seating them on the page blocks. Four remaining side contacts gone. (`en/maple/s3-rental.ts`)

- **Maple lobby.** Stepped the trim behind the brass and ended the panelling below the side rails. Cleared the remaining 18 contacts. (`en/maple/s8-lobby.ts`)

- **Maple beach chairs.** Stepped the back uprights out 12 mm. A first pass brought their edges within 4.5 mm of the crosspiece. Inset its ends 6 mm and all chair contacts cleared. (`en/maple/s2-sand.ts`)

- **Beach sheds.** Moved posts 5 mm out, clearing the clapboard at the foot of each. (`en/maple/s2-sheds.ts`)

- **Boatyard.** Brought the glass 6 mm forward and extended the dark cap 5 mm at each end. All 11 contacts cleared. (`en/maple/s4-boatyard.ts`)

- **Maple apartments.** Set legs 6 and 10 mm inside the edge. Cleared both sets of contacts. (`en/maple/s4-apartments.ts`)

- **Maple sheds.** Moved the horizontal trim down 6 mm to clear the cedar gable. (`en/maple/s4-sheds.ts`)

- **Maple road.** Sunk the loose chips by 4 and 8 mm in rotation. The last two pairs are gone. (`en/maple/s8-road.ts`)

- **Street props.** Brought ALTO and its lettering 6 mm forward together. Stepped overlapping paint on the Maple bus. In both games moved the rear rubber and red boards clear of their edges. The corresponding runs are clean. (`en/town/props.ts`, `town/props.ts`)

- **Beach.** Recessed pier support sides 5 mm. Brought board stripes and wall paint forward. Seated the plaster at each outside corner 4 mm inside the skirting, preserving the original lengths after a shorter trial changed the pack. Both street runs clear. (`en/town/beach.ts`, `town/beach.ts`)

- **Shop ledges.** Pulled the verticals through the cornice by 8 mm and inset the enamel edge by 5 mm. Thirteen distant pairs gone. (`town/buildings.ts`)

- **Centre.** Spaced the hanging bags in both horizontal axes, recessed the notice board 7 mm and raised glass by 6 mm. Checked all three again from a distance. (`town/centre.ts`)

- **Fuel station.** Dropped the yellow strip 10 mm to the edge of the bevel. (`town/east.ts`)

- **Town edge.** Brought the red markings on the backboards out 6 mm and Spanish windows 6 mm forward. Set alternate corrugated sheets in separate 3 mm height ranges, keeping the original 12 mm total variation. (`en/town/edge.ts`, `town/edge.ts`)

- **Angle irons.** Pulled the backing strip and equipment plate out 8 mm each. Cleared all 15 remaining contacts. (`town/fittings.ts`)

- **Shop interior.** Moved the wider end pieces forward 5 mm. Cleared six hits. (`town/inside.ts`)

- **South.** Staggered the wooden slats 9 mm and shifted the shelf front along the board by 4 mm. Cleared the remaining end contacts. (`town/south.ts`)

- **Thatch.** At (132,−8) two loose palm leaves shared 5 cm² with just 0.113 mm clearance. Raised alternate courses of loose leaves by 4 mm, retaining their host light patches. (`town/thatch.ts`)

- **Remaining small pieces.** Stepped the meter rim and face together, pulled the tape ends forward and set the roof window 10 mm clear of the wall. The two five-district scans each report zero. (`town/things.ts`)

## Finding and reproducing a pair

- Run `npx tsx tools/real/flicker.ts` at the repository root for both games. Optional `es` or `en`, then one or more of `town west far rooms` or room IDs. Use `--json` for face and piece numbers, normal, camera, target, overlap in m² and gap in metres. Scan the outdoor sets together for seams and occlusion across zones. The finder builds the actual indexed pieces, including loose parts and room detail, loads the local rock, and reads painted mesh positions without rendering textures.
- A bounding volume tree supplies pairs and tests sight lines. Clip each triangle against the other in its plane, require matching normals and strictly more than 1 cm². Compare different surface, tint or picture. Respect depth writes and polygon offset. Test normal gap against distance² × view cosine / (0.08 × (2²⁴ − 1)). Rank visible overlap by its projected area at a nearby sampled walkable eye, within 100 m (60 m for fine parts). Visibility uses sampled walkable camera positions.
- `npx vitest run tests/real-flicker.test.ts` takes about a second here. Checks include the red arcade, overlap threshold, colour, winding, distance, bias and an intervening wall.
- **Moving and painted surfaces.** The checker includes the indexed sign, decal, patina and grime sheets, light-map pieces with picture atlases, and the actual contact patch footprints from `touch.ts`. Shadow stamps from `years.ts` are already pieces. Two non-writers cannot fight each other, and two units of relative polygon offset leave at least one unit clear inside the geometric limit. The `Pads` under people and the soles are transient, biased, non-writing and outside the light export. Building entrances transition by a fade in `rooms/inside.ts`; the fixed leaves and curtains are included at their authored positions. Sampled Kit's subdivided moving cloth with the wind and folds from `wind.ts` and `sway.ts` at 0, .7, 2.3, 5 and 9.1 seconds against fixed faces. No further contacts from the moving poses in either street scan or clothes shop. This does not establish clearance throughout a continuous animation.

### Phone pictures

Run `CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/flicker-views.mjs /tmp/flicker es tools/real/flicker-views.jsonl 40` with that edition's sample server. Repeat with `en` and its port. Each PNG shows a 360 × 216 phone view, the camera 1 cm sideways aimed at the same target, then absolute RGB difference. The JSON lines preserve the eye, target and projected area for the field of view. To replay only the ranked twenty, use the lines containing `"pairRank"`. The two Palacio views above use `town_at.mjs` separately.

The first 28 file numbers cover distinct sites in the initial town and room scan after repairing the Palacio, grouping repeats by pair of source lines and position. I also checked repeated instances in the top twenty by individual triangle pair, including the same view in both towns where it ranked twice. The table gives that order. I compared the two camera positions on 799e83f93 with the same positions as repairs landed. File 2 improved from 519 changed pixels after the ceiling fix to 452 on final replay. The table uses the latter. The counts measure pixels in the central 179 × 107 with a sum of absolute RGB changes above 75. They include parallax and edges, so a change of count alone cannot show whether two surfaces swapped. In particular the glass and vertical bead are hard to judge by eye. The geometric check covers those as well.

| Pair | File | Edition and subject | Before | After |
|---:|---:|---|---:|---:|
| 1 | 1 | ES station kiosk | 2,073 | 1,938 |
| 2 | 29 | EN station kiosk | 2,073 | 1,938 |
| 3 | 2 | ES car rental ceiling | 1,292 | 452 |
| 4 | 3 | EN apartment bead | 56 | 55 |
| 5 | 4 | ES sill at x −17 | 1,037 | 551 |
| 6 | 30 | ES sill at x −34 | 978 | 532 |
| 7 | 5 | ES Abarrotes paving | 4,216 | 527 |
| 8 | 31 | ES Abarrotes paving, other side | 8,010 | 840 |
| 9 | 6 | ES restaurant beam | 1,451 | 198 |
| 10 | 32 | EN restaurant beam | 1,451 | 222 |
| 11 | 7 | ES office glass | 3,377 | 3,375 |
| 12 | 33 | EN office glass | 3,377 | 3,374 |
| 13 | 34 | ES sill at x −37 | 678 | 486 |
| 14 | 35 | ES sill at x −46 | 743 | 537 |
| 15 | 36 | ES sill at x −84 | 651 | 621 |
| 16 | 37 | ES sill at x 48 | 544 | 467 |
| 17 | 38 | ES sill at x 44 | 452 | 435 |
| 18 | 39 | ES sill at x 56 | 557 | 383 |
| 19 | 8 | ES bank brochure rack | 931 | 479 |
| 20 | 40 | ES station casing, upper end | 1,933 | 1,188 |

In files 5 and 31 a whole wedge of brick paving is replaced by a sheet of plaster on one step before the fix. After it, brick runs across both frames. In 6 and 32 the dark interruption along the underside of the beam is gone. In 30 and 34–39 the bright streak no longer tracks across the stone. Of the further views, 20 (visitor shop) and 28 (clothes shop) went from 666 and 428 changed pixels to zero. A few totals increased a little, for example 277 to 282 at the green shutter. The target triangles no longer share a depth there.

## Regression check

`npx tsx tools/real/flicker.ts --check` compares both editions to `tools/real/flicker-known.txt`. There are **no accepted pairs**. A new row or an extra occurrence returns status 1. `--list` prints the rows for comparison. The quick Vitest check also exercises the comparison with a removal, a replacement and a duplicate. All 25 tests passed across `real-flicker`, `real-graphics`, `real-rooms` and `real-runtime`.

## Limits and other findings

- In the straight-up Spanish car rental view (file 2), the phone sample drew **582,173 triangles**, above 515,000. Replayed that view in isolation and got the same peak on 799e83f93 and on the repaired scene. I left that pre-existing performance problem for work on what the renderer draws. In file 31 the peak went from 275,583 to 275,845 despite the same source face count. No detail or resolution was removed. Comparing the five joined districts before and after, Puerto Colibrí has 1,967,806 fixed and 239,082 loose triangles in both builds. Maple Harbor has 1,144,002 and 9,206 respectively. Rounding the new positions to 35 mm cells in `touch.ts` changes the number of automatic contact shadows from 8,915 to 8,921 and from 12,487 to 12,489 respectively. Each shadow is a generated two-triangle instance outside the light map.
- The finder tests parallel faces of different colours or surfaces inside the 100 m search radius (60 m for fine parts, the room diagonal indoors). It treats triangles of one piece as the same surface. It uses the centre of the overlap, 12 directions at up to 19 distances, the walkable map or room obstacles and a 1.65 m eye. Different heights, a slit off centre or a pose between samples can give a different result. It checks the geometry of the painted sheets without sampling the opacity of each letter. The picture check used Chromium software rendering on the phone tier. No physical phone or continuous playthrough was tested.

## What checked out

- For all ten district builds and all 52 room builds, compared the piece count, scale and a hash of the ordered index counts and packed light rectangles (x, y, width, height) with 799e83f93. All match. The west ruins also match, piece for piece. Light faces and lamps keep their counts. No new textures, shader changes or light bake.
- The final full two-edition check passed. As a control, I ran the same finder against the original Spanish game. It reported 7,718 triangle pairs in the five districts, 4,208 in the west and 1,003 in the rooms (12,929 total). A single surface can account for many pairs. The original English outdoor run found 10,059 pairs. I stopped the optional repeat of the original English rooms at handover, so there is no combined English before total here. The original stations returned 28 Spanish and six English pairs with status 1 under `--check`, against zero and status 0 on the fix. All 52 repaired room builds completed. The five fast finder tests took 2.65 seconds including startup on the loaded machine. `npx tsc --noEmit -p .` exited 0 with no diagnostics. `git diff --check` passed against 799e83f93.

## Reading of the brief

I used the 70 minutes and `hunt/flicker` from the assignment. I treated a visible pair as one that shares a projected patch over 1 cm² in the surface plane and can fall within one 24-bit depth step from a sampled walkable eye. Started from `origin/realistic-sample` at 799e83f93. No `tomas.md` there, so I took the owner's picture in `briefs/hunt/pics` first. Kept pictures out of commits.
