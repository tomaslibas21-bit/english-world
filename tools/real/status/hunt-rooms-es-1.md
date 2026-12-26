New light needed — airport, clinic, gas-station, car-rental.

# Puerto Colibrí · rooms-es-1

I used the 50-minute assignment limit and the four Spanish interiors at edb71bce7. I checked the film leads against this branch and the earlier room and lettering reports. I treated the open middle of the clinic as circulation space. I kept the spelling Autodeclaración from the later lettering pass (ffeb9b28e). The lesson says Auto declaración.

## Repairs

Files are under `src/game/real/rooms/` unless stated otherwise.

- **Airport entrance.** The walking camera cropped the left lane on phones and the top of ADUANA on computer. The arrivals board already cleared it on this branch. At the plan spawn, yaw π, after 90 frames of Follow, both learner heights lost 51 px on a 390 × 844 phone. In `airport.ts` I hung ADUANA farther into the hall at z = −2.8, still centred on the two lanes, now 3.66–4.50 m high. I increased the title area and pixel density and raised the welcome strip 18 cm. `npx tsx tools/real/check_customs.ts` projects the actual panel at two recorded poses. Minimum margins went from −51.4 to +19.8 px on the phone and −4.8 to +68.4 on computer.
- **Airport sight lines.** I cast 31 × 9 rays at the panel from x = −1, 0, 1, each at heights 1.65 and 2.1 m and z = 12.5, 11.4 and 10.7. Glossy shapes crossed 12 rays before, zero of 5,022 after. I also ran Follow at heights 1.70 and 1.82 m at 360 × 800, 390 × 760, 390 × 844, 430 × 932, 720 × 405, 960 × 540 and 1280 × 720. Across those 14 views the smallest frame margin was 14 px, the smallest gap to the welcome strip 6 px and to the baggage sign 4 px.
- **Hummingbirds.** The flock looked like black cut paper. Body grids reversed their rows and flipped the faces. In `airport.ts` I removed the second reversal and faced the wing and tail skins outward. I used the same vertices to shade the wings from a brighter shoulder to a darker tip, with pale breasts and contrasting throats. I tested the normals at the crown of the middle cross-section against the vector from the two edges' midpoint. Inward backs went from 46 to zero. Pieces hit first from the back by `check_room.ts` fell from 245 to 56, including some wing edges.
- **Polished floor.** The old streaks under posts and wheels pointed in fixed directions. I kept the contact marks and grouped the soft images from `airport.ts` into one moving buffer via an optional `floorImages` call in `set.ts` and `room.ts`. A virtual point h below the floor projects h/(eye height + h) of the way from foot to eye in plan, capped where the polish blurs it out. This is a soft approximation with no extra render pass. After `slim` and upload I checked from front, behind, oblique, near floor and entry positions. All 600 projections (60 quads × 5 × 2 tiers) were finite and on the camera side of their feet.
- **Airport trolleys.** Four carts against the mural shared the same line of tubing for over half a metre. Tyres were open cylinders. In `airport.ts` I tapered the racks to leave 50.4 mm between the centres of adjacent 40 mm rails. The open centre takes the next front castor. Each wheel now has two sidewalls, a hub and fork.
- **Airport planter.** The earlier pass already replaced the row of identical agaves. Their bed still used the same glossy `granito` as the inlaid floor bird. In `airport.ts` I switched to the soil used by the palms, varied the small rosettes' shape and colour and brought the matte limestone up to 35–85 mm radius. Still 32 stones on phone, 64 on computer.
- **Clinic curtains.** I traced the top of the gathered cloth at 2.68 m. The two front panels added up to 3.069 + 2.740 = 5.809 m, 45 cm short of the 6.26 m rail. In `clinic.ts` and `clinic-things.ts` I set the fold depth from the required flat width. The measured result is 3.518 + 3.482 = 7.000 m, enough for 74 cm overlap. I kept the 4.21 m side return, rail, hooks, hem height, gap, collision rectangles and doctor in place. The curtains stay open during play.
- **Clinic desks.** Bright squares broke the marble pattern around the plant and monitor. In `clinic.ts` I replaced opaque copies of both worktops with soft contact shadows. I put the pot behind the leaflets, gave all ten paper backs and kept their feet within the box. Diabetes and Vacunas are now visible. The final clinic check found no unsupported pieces. It still reports 44 pieces viewed from behind, mostly chair parts and small props.
- **Clinic card reader.** The glass and terminal crossed one another. Centres were 80 mm apart for a reader 90 mm across and a glass 100–110 mm across. Two 28 mm sweets had centres only 14 mm apart. In `clinic.ts` I moved the glass 65 mm, leaving at least 37.5 mm clear. The closest sweets now touch at one diameter on both tiers. The phone draws three, the computer nine. I also closed 1 mm gaps between files and the 2 mm gap under the gel dispenser, omitting hidden faces.
- **Gas station.** From the hats and snacks the switch duct masked part of EXTINTOR. Its 24 mm width fell at 6.388–6.412 m along the wall, inside the sign at 6.25–6.45. In `tienda.ts` I moved the switch and its whole run to 6.02 m. Its right edge is now 6.032, leaving 218 mm clear, also clear of the framed map.
- **Rental display.** Each brochure consisted of two inclined faces 12 mm apart from bottom to top. They had nothing to lean against. In `rental.ts` I folded the same 34 faces in pairs. I measured all 17 folded cards. Maximum top gap went from 12 to 0 mm and each base spans 80 mm within its shelf.

## Airport · before and after

I rated 88 initial pictures in pairs, taking the weaker view into account. I used `room.mjs` with guests, the woman learner for walking and talk, otherwise a 1.65 m eye. For the repeat close-ups I also hid guests to expose the geometry. The upright phone is 390 × 760 for walking and talk, landscape 720 × 405 for looking around. Computer 960 × 540. The original pictures use the supplied lighting. After changing fixed shapes I used `--raw` and exposure 1.18, so the new ratings cover geometry and legibility. The final shadows still need a check with the new lighting. A dash in the second score means I did not repeat that exact stop. Each row describes the original view first. I rechecked clinic entry, curtains, both worktops and the rental display on both tiers. The second clinic walk and conversation with people, plus the rental fold and replacement window close-ups, were reviewed on phone only before the cutoff. I measured the final sweets and gel bottle geometry on both tiers.

| View | Before | After | What stands out |
| --- | ---: | ---: | --- |
| Walking in | 5.5 | 8 | Customs was cropped, especially on the phone. Both lanes and the heading fit above baggage services. |
| Under the flock | 5.5 | 8 | Black wings and no readable throats or breasts. Turquoise, blue and violet wings show against the battens. |
| Queue | 6.5 | 8 | Posts had only a dark halo on the polished floor. Short reflections also line up when looking back at the entrance. |
| Case trolley | 6.5 | 7.5 | The old wheel marks stayed fixed. Still subtle on phone, but each tyre has a distinct dark reflection. |
| Nested trolleys | 6.5 | 8 | Dark holes at the tyres, bars run together where the carts nest. Continuous tyres and separate tapered rails. |
| Tile planter | 7 | 8 | Two agaves now, with four small offsets and three ferns on computer. Polished brown fill swallows the limestone on a phone. Stone chips, blue and orange rosettes read on phone. |
| Door at eye height | 7.5 | 8 | Dark birds clumped at the top. Complete lane board under the welcome strip. |
| Right of door | 7.5 | 8 | A wing broke the outline. The birds now clear the lettering. |
| Lane exit | 8 | 8 | Dog, lectern and lanes make the checkpoint clear. The sign stays out of the way at the lectern. |
| Talking at baggage | 8 | — | Face reads well, a lot of light on the hands and tray. |
| Carousel | 8 | — | Cases and metal edges are distinct. |
| Gates | 8 | — | Security arch cuts across distant gate at an angle, tray instructions clear. |

## Other rooms · before and after

| Clinic | Before | After | What stands out |
| --- | ---: | ---: | --- |
| Walking in | 7.5 | 8 | Clear path between reception and chairs. The bed faces a very wide gap. The line on the floor leads through the new folds to the doctor. |
| Door at eye height | 7.5 | 8 | Corners furnished. The rail exceeded the fabric width. New stacks hold enough cloth without closing the path. |
| Exam bay | 6.5 | 8 | The original panels were too short. The deeper pleats hang from the same hooks and can cover the bed. |
| Bed | 8 | 8 | Thin paper, slanted bolster and instrument trolley all read. |
| Lung poster | 8.5 | 8.5 | Correct punctuation, even on phone. |
| Doctor | 7 | 7 | Broad grey collar under her chin in both views, especially on computer. |
| Office side | 7.5 | 7.5 | Visible weave but a rigid-looking stack of pleats. Deeper folds, still regular. |
| Basin | 8 | — | Bare cupboard fronts above a well-stocked counter. |
| Waiting sofa | 8.5 | — | Herb mural, daylight and parked pushchair distinguish this corner. |
| Check-in | 6.5 | 8 | Square patches on marble. Snake plant masked the health leaflets. Now the veining continues under the monitor and both leaflet titles show. |
| Consultorio 2 | 8 | — | Scale, sky-lit path, chart and cold storage, readable sign. |
| Island | 8 | — | Leaves vary in silhouette. Lowest plants recede on phone. |

| Car rental | Before | After | What stands out |
| --- | ---: | ---: | --- |
| Walking in | 8 | — | Easy to find the agent. Lamps nearly graze the large sign in portrait. |
| Door at eye height | 8.5 | — | Distinct work, waiting and display areas. |
| Talking to Andrés | 8 | — | Unobstructed face, shadow under fingers. |
| Contract | 8.5 | — | Signed form, key 4 and GPS units read separately. |
| Keys | 8 | — | Empty pegs and numbers align, mixed key tags. |
| Rates | 8.5 | — | Clear daily prices, insurance, departures and returns. |
| Waiting | 8 | — | Different views of the equipales and local map, tyre stack very dark. |
| Display car | 7 | 8 | Leaflets stood on edge leaning into empty air. Folds now stand on two feet. |
| Right window | — | 8 | The free camera at (3.7, 1.65, −1.45) is inside a guest. Rejected this position as a player view. Retried clear of the guest at (2.85, 1.65, −1.34). Blinds and extinguisher are visible. |
| Exit | 8 | — | Child seats visible by the door. Hard edge to the dark floor scuffs. |

| Gas station | Before | After | What stands out |
| --- | ---: | ---: | --- |
| Walking in | 7.5 | — | Learner starts close to the short shelf. Left side leads to the cashier. |
| Door at eye height | 8.5 | — | Ice chest, mural, fuel board and till are easy to distinguish. |
| Talking to Paco | 8 | — | Face and hands clear. Top shelf behind him sparsely stocked. |
| Till | 8.5 | — | Register total matches the sale and the reader faces the buyer. |
| Ice | 8 | — | Glass and bag print visible through the frost. |
| Coffee | 8 | — | Customer fills most of the alcove, sign still clear. |
| Snacks | 8 | 8 | Shelves varied. Conduit across red sign beyond them. The entire symbol shows beyond the shelves now. |
| Drinks | 8 | — | Glazed doors, lit shelves and crates. Dark end trim looks solid from aisle. |
| Hats and ATM | 6.5 | 8 | White conduit crossed the extinguisher symbol and word. The duct now runs between the map and sign. |
| Exit | 8 | — | Clear sight of the road, shaded mat and returnable water jugs. |

Extra close-ups after the repairs at eye height, marked out of 10 on the same basis as the other views.

| Stop | Mark | What stands out |
| --- | ---: | --- |
| Airport, facing back from the posts | 8 | Reflections have switched sides below the feet. |
| Clinic, leaflet box | 8 | Diabetes and Vacunas are now in front of the leaves. |
| Clinic, doctor's desk | 8 | Grain continues through contacts. Keyboard is still plain on phone. |
| Rental, close to the stand | 8 | Both faces meet at the fold. The paper is very thin in side view. |
| Shop, beside the sign | 8.5 | Clear map edge, switch, symbol and label. |

## Checks on the changes

- `check_ways.ts airport clinic car-rental gas-station` passed again. I compared the generated lamps, windows, solids, tall barriers, fans, guests and seat positions with edb71bce7. All four layouts matched. No extra material names. The light packing scales remain 1.632, 1.177, 1.386 and 1.000 respectively, and each picture atlas ends at the original row.
- I ran `check_camera.ts` with esbuild supplying Vite’s DEV flag as false. Plain tsx trips on `import.meta.env.DEV` in six.ts. Across 62,500 poses in airport, 9,100 in clinic, 6,900 at rental and 5,900 in the shop per device, the camera never went outside a room. Peak submitted triangles at the new airport door with guests were 457,421 phone and 1,412,074 computer.
- `npx tsc --noEmit -p .` exited 0 with no diagnostics. I used `tools/real/heavy.sh` to queue it. Its only output on the final run was the queue notice from the shell wrapper. `git diff --check edb71bce7` was clean.
- No added assets, shader changes or reduction in image resolution. The seven changed game modules together grew from 92,695 to 93,327 bytes (+632, estimated by minifying each with esbuild and gzipping at level 9). I counted generated triangles after `RoomSet.detail`, before batching. The renderer can drop more when making the meshes.

| Room | Phone before | Phone after | Computer before | Computer after |
| --- | ---: | ---: | ---: | ---: |
| Airport | 182,592 | 182,560 | 431,639 | 430,999 |
| Clinic | 107,709 | 107,684 | 200,498 | 198,206 |
| Gas station | 167,476 | 167,476 | 267,232 | 267,232 |
| Car rental | 72,368 | 72,368 | 134,408 | 134,408 |

## Left for others

- The doctor’s collar forms a broad grey block below her chin, with skin showing again between it and the shirt. At 960 × 540 it covers about 45 pixels vertically. Reproduce in `room.mjs` using `--hero=woman --guests` with `{"at":[1.5,-3.2],"rot":2.96159,"talk":true,"chat":"carter","w":960,"h":540}`. I left this at 7 for the character team. People and clothes are outside this assignment.
- The phone camera’s fastest jump in the airport is 1.24 m in the spin test, above the 1.20 m warning. Same before and after, also recorded in hunt-es-r6.md. I left camera behaviour and all routes alone.
- The fixed-only support check flags 5,527 airport pieces in 425 groups. It omits `k.loose` supports. The largest groups are leaves and fittings around the baggage carousel. I saw no floating load in the carousel views. The cold cabinet end trims in the shop drew back hits, but meet the floor in code and look solid from the aisle. I left these as observations.
- I did not run a light bake. Recheck the bright welcome strip and flock, the curtain pleats, both counters and the two small displays after the four new light maps land.

## What already worked

I left the clinic’s existing herb mural, waiting area, pushchair and clear central route intact. Both marks of “¡Respira hondo!” show over the doctor. The scale, height chart and sign for Consultorio 2 are in place. The arrivals board, bilingual lane names, numbered keys, contract and rental rates, and the matching till and reader total at El Faro all survived this pass. I left the first-round lettering fixes in place. No lesson or dialogue edits.
