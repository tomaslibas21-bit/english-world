New light needed — airport, clinic, gas-station, car-rental.

# Puerto Colibrí · rooms-es-1

I followed the assignment’s 50-minute limit and checked only the four Spanish interiors at edb71bce7. I treated the film as leads to check against the current game. I read the earlier room and lettering reports first. I give each stop one mark taking the weaker of the two devices into account.

## Repairs

- Airport, door. In `src/game/real/rooms/airport.ts` I hung ADUANA farther into the hall at z = −2.8, still centred on the two lanes. Its face now spans heights 3.66–4.50 m. I increased the type area for the title and the pixels per metre, and raised the welcome strip 18 cm to clear it. `npx tsx tools/real/check_customs.ts` projects the actual sign at the two recorded camera poses. Its minimum margins went from −51.4 to +19.8 px on the phone and −4.8 to +68.4 on computer. Repeating the 5,022 rays across the resized panel gave **zero** hits in front of it.
- Airport, under the vault. In `airport.ts` I removed the second reversal on the backs, breasts and throat patches and faced the wing and tail skins outward. Kept the same outlines and suspension points. The existing wing vertices now shade from a brighter shoulder to a darker tip, with jewel colours, pale breasts and contrasting throats. A dot product at the crown of the middle cross-section against the vector from the two edges' midpoint now finds 0 inward backs among 46 birds.
- Airport, against the mural. All four trolleys had parallel 66 cm tracks sharing the same line for over half a metre. The tyres were open cylinders. In `airport.ts` the racks narrow towards the nose, so adjacent straight rails are now 50.4 mm apart for 40 mm tubes. The open centre takes the next front castor. Each wheel has two sidewalls, a hub and fork. The revised carts and earlier changes together remove 56 phone and 664 computer triangles after `RoomSet.detail`. The sign and bird changes alone cut the checker’s first hits from the wrong side from 245 pieces to 56, including a few small edges of the wings.
- Airport, terrazzo. The old soft wheel streaks faced a single direction. Post streaks always went towards +z. I kept the contact marks, and grouped the soft images from `airport.ts` into one moving buffer via an optional `floorImages` call in `rooms/set.ts` and `rooms/room.ts`. No shader or extra render pass. A point h below the floor projects h/(eye height + h) of the way from foot to eye in plan, capped where the polish blurs it out. This is a soft approximation. After `slim` and upload I checked alignment from front, behind, oblique, near floor and entry positions. 60 quads × 5 × 2 tiers gave 600 finite images on the camera side of their feet, none misdirected.
- Airport, round planter at the fork. The bed used the same glossy `granito` as the inlaid floor bird. In `airport.ts` I switched to the soil already used by the palms, varied the small rosettes' shape and colour and brought the matte limestone up to 35–85 mm radius. Counted 32 stones on phone, 64 on computer, as before. The whole airport now has 182,560 / 430,999 triangles after detail, down 32 / 640. Packing scale holds at 1.632 and the picture sheet still ends at row 3695.
- Clinic, examining couch. In `clinic.ts` and `clinic-things.ts` the two gathered front panels now use a target flat width to determine fold depth. Width after the seeded variation is 3.518 + 3.482 = 7.000 m at the top. They could overlap by 74 cm. No change to the side return, rail, hook count, hem height, gap between the stacks, collision rectangles or doctor's position. The curtains stay open during play.
- Clinic, reception and office. Bright squares broke the marble pattern around the plant and monitor. `clinic.ts` used little opaque copies of the worktop with independent lighting on both desks. I replaced them with the existing soft contact marks. Moved the pot behind the leaflet box, gave the ten single faces paper backs and kept their feet within the box sides. The clinic check now finds no unsupported pieces, and the back of a leaflet is no longer among the most frequent backwards hits.
- Clinic, at the card reader. In the closer reception view the glass and terminal crossed one another. Their centres were 80 mm apart for a reader 90 mm across and a glass 100–110 mm across. Two 28 mm sweets had centres only 14 mm apart. In `clinic.ts` I moved the glass 65 mm along the desk, leaving at least 37.5 mm clear, and seated the sweets against one another. The minimum distance in units of their diameter is now 1.00 on both tiers. The phone draws three, the computer nine. I also closed the 1 mm gaps between files and the 2 mm gap under the gel dispenser, omitting hidden faces. Including both desks, the clinic now uses 107,684 triangles on phone (down 25) and 198,206 on computer (down 2,292), measured after `RoomSet.detail`.
- Gas station, right wall by the ATM. In the PC and phone views from the hats and snacks the switch duct masked part of EXTINTOR. Its 24 mm width lay at 6.388–6.412 m along the wall, inside the sign at 6.25–6.45. In `tienda.ts` I moved the switch and its whole run together to 6.02 m. Its right edge is now 6.032, leaving 218 mm clear, also clear of the framed map. The extinguisher stays below its sign.
- Car rental, round stand next to the display car. Each brochure consisted of two inclined faces 12 mm apart from bottom to top. They had nothing to lean against. In `rental.ts` I folded the same 34 faces in pairs, centring each ridge between two feet. Measured the generated vertices of all 17 folded cards. Maximum top gap went from 12 to 0 mm and each base spans 80 mm, still within its shelf. The three shelf diameters, printed faces and atlas are unchanged.

## What I found on the fetched branch

- The arrivals board already cleared the customs sign at the door. I cast 31 × 9 rays at the panel in airport.ts from x = −1, 0, 1, each at heights 1.65 and 2.1 m and z = 12.5, 11.4 and 10.7. No board in the way on any of the 5,022 rays. A small part of a glossy shape crossed 12 rays, all from the right. The original sign spanned x = −3.65 to −0.35 at z = 1.9312, y = 4.14 to 5.14.
- I kept the spelling Autodeclaración in the later signs-es pass (ffeb9b28e). The lesson says Auto declaración for the same lane. The poster in clinic.ts already draws both marks in “¡Respira hondo!”. The first room pass added an L-shaped rail with curtains 2.81, 1.44 and 1.17 m wide. The opening faces the doctor.
- Before edits, `npx tsx tools/real/check_ways.ts airport clinic car-rental gas-station` passed all four, including exits and the conversation approaches. I recorded the fixed meshes, light coordinates, lamps, glass and obstacles for comparison.

## What the camera and fabric checks caught

- At spawn the walking camera cut off the left lane and part of the title at 390 × 760. At 390 × 844 the board starts 51.4 px outside the left edge. At 960 × 540 the top is 4.8 px above frame. This happens even with nothing between the sign and the eye. Measured by projecting all four corners after 90 frames of Follow at the plan spawn, yaw π, learner height 1.70 m. The 1.82 m learner also loses 51 px on the taller phone.
- The mobile under the vault looked like black cut paper even on the computer. In airport.ts the body grids both reverse their rows and flip the faces, so their outsides point inward. The feathers also show their inside faces. The old back colours have no linear channel above 0.03. The room checker hits the backs of glossy surfaces throughout the flock.
- At the doctor's, tracing every segment of the gathered net at 2.68 m gives 3.069 + 2.740 = 5.809 m across the front. That is 45 cm short of the 6.26 m rail. The return is already 4.21 m of cloth on 2.85 m of rail. The current poster is legible with both marks in close-up and above the doctor on a phone. Waiting seats, pushchair, painted herbs, planted island, reception, scale, chart, cooler and sink already fill the edges. I counted the clear centre as circulation space.

## Airport · before and after

Each row combines the computer and phone at the same stop. I used room.mjs with guests, the woman learner for walking and talk, otherwise a 1.65 m eye. The upright phone is 390 × 760 for walking and talk, landscape 720 × 405 for looking around. Computer 960 × 540. The original pictures use the supplied lighting. After changing fixed shapes I used `--raw` and exposure 1.18, so the new ratings cover geometry and legibility. The final shadows still need a check with the new lighting. A dash in the second score means I did not repeat that exact stop.

| View | Before | After | What stands out |
| --- | ---: | ---: | --- |
| Walking in | 5.5 | 8 | Customs is cropped, especially on the phone. Both lanes and the heading fit above baggage services. |
| Under the flock | 5.5 | 8 | Black wings and no readable throats or breasts. Turquoise, blue and violet wings show against the battens. |
| Queue | 6.5 | 8 | The pole feet have dark haloes but almost no length on the polished floor. Short reflections also line up when looking back at the entrance. |
| Case trolley | 6.5 | 7.5 | Wheels sit on blobs that don't follow the eye. Still subtle on phone, but each tyre has a distinct dark reflection. |
| Nested trolleys | 6.5 | 8 | Dark holes at the tyres, bars run together where the carts nest. Continuous tyres and separate tapered rails. |
| Tile planter | 7 | 8 | Two agaves now, with four small offsets and three ferns on computer. Polished brown fill swallows the limestone on a phone. Stone chips, blue and orange rosettes read on phone. |
| Door at eye height | 7.5 | 8 | Both signs can be read, dark birds still clump at the top. Complete lane board under the welcome strip. |
| Right of door | 7.5 | 8 | The boards clear each other but a wing breaks the outline. The birds now clear the lettering. |
| Lane exit | 8 | 8 | Dog, lectern and lanes make the checkpoint clear. The sign stays out of the way at the lectern. |
| Talking at baggage | 8 | — | Face reads well, a lot of light on the hands and tray. |
| Carousel | 8 | — | Cases and metal edges are distinct. |
| Gates | 8 | — | Security arch cuts across distant gate at an angle, tray instructions clear. |

## Other rooms · first marks

| Clinic | /10 | What stands out |
| --- | ---: | --- |
| Walking in | 7.5 | Clear path between reception and chairs. The bed faces a very wide gap. |
| Door at eye height | 7.5 | Corners furnished. Rail spans more than the folded cloth allows. |
| Exam bay | 6.5 | The stacked panels cannot cover the full width. |
| Bed | 8 | Thin paper, slanted bolster and instrument trolley all read. |
| Lung poster | 8.5 | Correct punctuation, even on phone. |
| Doctor | 7 | Broad grey collar under her chin in both views, especially on computer. |
| Office side | 7.5 | Visible weave but a rigid-looking stack of pleats. |
| Basin | 8 | Bare cupboard fronts above a well-stocked counter. |
| Waiting sofa | 8.5 | Herb mural, daylight and parked pushchair distinguish this corner. |
| Check-in | 6.5 | Square patches on marble. Snake plant masks the health leaflets. |
| Consultorio 2 | 8 | Scale, sky-lit path, chart and cold storage, readable sign. |
| Island | 8 | Leaves vary in silhouette. Lowest plants recede on phone. |

| Car rental | /10 | What stands out |
| --- | ---: | --- |
| Walking in | 8 | Easy to find the agent. Lamps nearly graze the large sign in portrait. |
| Door at eye height | 8.5 | Distinct work, waiting and display areas. |
| Talking to Andrés | 8 | Unobstructed face, shadow under fingers. |
| Contract | 8.5 | Signed form, key 4 and GPS units read separately. |
| Keys | 8 | Empty pegs and numbers align, mixed key tags. |
| Rates | 8.5 | Clear daily prices, insurance, departures and returns. |
| Waiting | 8 | Different views of the equipales and local map, tyre stack very dark. |
| Display car | 7 | Leaflets beside the car stand on edge leaning into empty air. |
| Right window | — | The free camera at (3.7, 1.65, −1.45) is inside a guest. Rejected this position as a player view. |
| Exit | 8 | Child seats visible by the door. Hard edge to the dark floor scuffs. |

| Gas station | /10 | What stands out |
| --- | ---: | --- |
| Walking in | 7.5 | Learner starts close to the short shelf. Left side leads to the cashier. |
| Door at eye height | 8.5 | Ice chest, mural, fuel board and till are easy to distinguish. |
| Talking to Paco | 8 | Face and hands clear. Top shelf behind him sparsely stocked. |
| Till | 8.5 | Register total matches the sale and the reader faces the buyer. |
| Ice | 8 | Glass and bag print visible through the frost. |
| Coffee | 8 | Customer fills most of the alcove, sign still clear. |
| Snacks | 8 | Shelves varied. Conduit across red sign beyond them. |
| Drinks | 8 | Glazed doors, lit shelves and crates. Dark end trim looks solid from aisle. |
| Hats and ATM | 6.5 | White conduit crosses the extinguisher symbol and word. |
| Exit | 8 | Clear sight of the road, shaded mat and returnable water jugs. |

## Checks on the changes

- `check_ways.ts airport clinic car-rental gas-station` passed again. I compared the generated lamps, windows, solids, tall barriers, fans, guests and seat positions with edb71bce7. All four layouts matched. No extra material names. The light packing scales remain 1.632, 1.177, 1.386 and 1.000 respectively, and each picture atlas ends at the original row.
- I ran `check_camera.ts` with esbuild supplying Vite’s DEV flag as false. Plain tsx trips on `import.meta.env.DEV` in six.ts. Across 62,500 poses in airport, 9,100 in clinic, 6,900 at rental and 5,900 in the shop per device, the camera never went outside a room. Peak submitted triangles at the new airport door with guests were 457,421 phone and 1,412,074 computer.
- `tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio` was clean on the airport, signs, rental and curtain repairs.

## Left for others

- The doctor’s broad grey band is especially conspicuous immediately below her chin when talking. I left this at 7 for the character team. People and clothes are outside this assignment.
- The phone camera’s fastest jump in the airport is 1.24 m in the spin test, above the 1.20 m warning. Same before and after, also recorded in hunt-es-r6.md. I left camera behaviour and all routes alone.
- I did not run a light bake. Recheck the bright welcome strip and flock, the curtain pleats, both counters and the two small displays after the four new light maps land.
