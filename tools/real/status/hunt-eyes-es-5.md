New light needed · Puerto Colibrí · pharmacy and town west (both west light sheets)

# Puerto Colibrí · Hotel Mar Azul and the west end of the avenue

I used the specific 50-minute limit for this assignment. The Spanish sample is from edb71bce7, the SHA returned by both the requested fetch and `git ls-remote origin refs/heads/realistic-sample`. The checkout tracks only main by default. I used the fetched commit in the separate worktree. There was no tomas.md.

I scored the lobby, garden, pool, pharmacy and western avenue separately. The street includes both shop fronts. At the edges shared with the promenade and café street I judged the view into this patch. I left the first round's room numbers, 18:10 sunset, sale 214 and pool climb changes in place.

The weakest views were the fig pot piercing the pharmacy seat (5.3), the unsupported rescue ring (5.4), the floating rail and laundry trolley and the blank domino game (5.6). I kept changes to fixed pieces together by lighting area. Phone legibility at the hotel entrance came before the small props.

## Repairs and repeat views

### Pharmacy · fixed geometry in `src/game/real/rooms/pharmacy.ts`

- F8 **5.3 → 7.9**. Looking from (3.76, 1.65, 3.32) the curved lip of the pot used to run up through the waiting chair. Moved the fig with its pot 15 cm towards the window and reduced the pot radius 1 cm. The nearest point of the seat is at least 31 cm away in z alone, clear of the 27.6 cm lip. The same view and a second one from (4.9, 1.33, 4.7) now show floor between them.
- F9 **5.8 → 7.6**. At (1.4, 1.65, 1.47) a row of bottles hung in space. Matched the glass height to the row, made its edge visible with a 16 mm channel between the posts and joined the strip light to the upper frame. The repeat shows the channel supporting the whole row. F7 keeps its sightline over the case.
- F1 **6.7 → 7.7**. The first display on the left through the door was a pallet with two 30 cm end packs squeezed into the roughly 38 cm gap between long rows. Repacked the ends one across, trimmed the hidden core and rested four bags on it. Repeat from (−0.36, 1.65, 3.98) shows intact seams at both front corners and across the top. Same offer, four designs, same pallet.
- F2 **6.9 → 7.8**. Both counter signs now hang with 2.23 m clearance. From (0.6, 1.65, 1) their projected tops fall below the shop name. There is a visible strip of shelving between them and the name board. F4–6 and F10–12 are byte-identical on the second desktop geometry pass. F3 still has the collar issue.

The pharmacy now has 119,330 / 207,102 room triangles, down from 120,906 / 208,802 (phone / PC). Counts include loose detail and phone thinning. Positions, normals and UVs are finite. Solids, tall objects, lamps, windows and people have the same combined fingerprint, 1153564580. The light atlas placement did change.

Repeated all 12 angles and the corner of the pallet with people on the phone without the old light map. The packet seams and glass supports read clearly. Both signs now clear the shop name. The scores are provisional pending new baked light.

### Hotel · signs in `src/game/real/rooms/hotel.ts`

- H1, H2 and H9. At 760 × 428 the hairlines in the hotel name were isolated dots. The second line and the two floor indicators nearly vanished. Opaque blue enamel now carries the same hotel name and reception text, with warm bold lettering and a fine brass line. The lift numbers have a dark ground. From H2 (0, 1.65, 4) the lit phone repeat shows both lines clearly, **6.1 → 8.3**. The follow view H1 also shows both lines, **6.0 → 8.1**. The H9 crop at 5 m shows a bright 3 and PB, both still very small, **7.6 → 7.7**. The layers behind the signs keep their places in the light atlas but are no longer drawn.
- H7. Coming from the drinks, the chalkboard disappeared between the three sticks. The wooden board now carries a reverse face with opposite winding and normals using the same atlas patch. The same repeat view at (2.94, 1.65, 7.26) now shows a complete board. The front is byte-identical on the PC geometry pass. The lit phone repeat from behind also shows wood between the three supports. The printed face and all times are unchanged. H7 including the reverse **7.1 → 7.7**.
- Checked all fixed positions and packed rectangles before and after (same rolling hash 860771723), as well as solid, lamp, glass and guest data (−1694297636). Rendering 166,302 / 266,517 room triangles instead of 166,312 / 266,535. Verified that the loose face reverses both indices and normals on both tiers. Both rooms pass `tools/real/check_ways.ts hotel pharmacy` after the pharmacy work.

### Hotel · dominoes in `src/game/real/rooms/hotel.ts`

- H10 **5.6 → 7.6**. A guest looking down at the café table saw 21 blank white blocks. Printed a double-six game onto the existing faces, with a brass pin in the centre and each player's hand facing their seat. Checked by counting the circles in the print callbacks through the UVs of the actual pieces. Both tiers have 21 distinct pairs, 11 on the table and ten standing. The sequence is 63 33 35 51 11 14 42 26 60 04 45. All ten joins match, both doubles are crosswise and none of the ten standing faces points away from its chair. Kept the spacing beside doubles to leave the bake intact. At (4.07, 1.65, 4.69) the lit phone repeat shows spots, clearest on the nearer run. The two players see the standing faces. From (3.91, 1.3, 4.92) the matching ends and off-white edges read separately even at phone size.

### Hotel · check-in in `src/game/real/rooms/hotel.ts`

- H4 **6.9 → 7.6**. Five almost blank rectangles at arm's length now have alternating dark and cream hotel sleeves with a setting sun and the sea in the lobby's colours. Both prints share the existing picture sheet. Verified five top faces have the artwork on both tiers and all 23 additional prints (including the dominoes) fit. Same light placement and triangle totals as for the signs. The phone crop shows the sea and sun on the top sleeve at (0, 1.65, −3.37). The tiny print is decorative here.

### Hotel grounds · one set of changes for the west bake

- P8 **5.4 → 7.9**, G9 **6.1 → 7.7**. The rescue ring hung on two rods going right through it and ending short of the fence. In `src/game/real/town/props.ts` the hooks now start at the centre of the high rail (−111.50, 1.25, −31.60 ± 0.09), descend behind the ring, run under its upper arc and turn up at the front. Pulled the rope in at its four contact points on PC. Checked from the path, from the water side and close along the fence. Pickets now reach the actual grass at 0.14 m. Kept both gateposts and removed the four coincident corner posts.
- P2 **5.6 → 7.9**. The open end of the handrail beside the steps hung 48.8 cm above the floor underwater. Extended it in the same file to y −1.012 m, 4 mm into the bed. The repeat from (−104.8, 1.8, −26) shows the whole descent. The ladder and climb are untouched.
- G5 **5.6 → 7.9**, G4 **6.7 → 7.7**, A9 **5.9 → 7.7**. Behind the hotel the laundry cart stopped 53 and 60 mm off the ground. In front, the luggage cart had hollow wheels with daylight above and below. In `src/game/real/town/west.ts` both carts have capped rubber wheels and the rear handles reach them. Measured the paving (0.147 m) and grass (0.140 m) directly by ray casting. Set each pair on its own surface. The front wheels reach the platform at 0.310 m. Checked both from the approach and down at axle height.
- G6 **5.8 → 7.7**, G10 **7.2 → 7.6**. The laundry at the back floated away from the wire. Each top seam now follows the line's sag in `west.ts`, with three slightly different lengths and folds opening towards the hems. Checked the full line from the road and up close from (−84.4, 1.75, −45.5).

Before distance simplification, the west section went from 362,142 to 362,128 triangles on phone and 382,498 to 382,484 on computer. Savings came from the duplicate posts, the trolley undersides and one row of cloth vertices. No changes to the shaders, external assets or dialogue.

## Verification

- I repeated all 12 indoor views per room with people on the phone at 760 × 428, plus a closer look at the dominoes, easel back and pallet. The hotel used baked light and peaked at 396,009 triangles on the return. The pharmacy used `--raw` while it awaits fresh light and peaked at 237,373. These are counts for the inspected frames. The first shot in the sample includes extra work and the camera order differed between runs.
- The project check caught a type inference error in the new test. I annotated the gap in metres as a number, then `npx tsc --noEmit -p . --incremental --tsBuildInfoFile /workspace/scratch/hunt.tsbuildinfo` exited 0 with no diagnostics.
- `npx tsx tools/real/check_mar_azul.ts` passed. This new check casts a ray onto the real grass and concrete beneath each wheel. It tests all eight tyres to 2 mm and every point around the end of the handrail against `hotelPoolBed` plus the cinematic paving offset. The larger town support test allows 10 cm of air.
- Regenerated `src/game/real/town/ways.json` with `npx tsx tools/real/walkmap.ts`. Round trip and `--check` passed, 1,379,310 triangles. Compared all 1,343,023 cells against edb71bce7. Main floor heights, jump distances and jump heights match. Fourteen obstacle distances change by 1 cm by the sheets and the ring. Six fine floor samples in five cells change, all with at most 9.1 cm of clearance at centre and corners, inside the learner's 30 cm radius. The two paths past the laundry (x −90 to −83, z −45.5 and −43.8, sampled every 2 cm) still have at least 51 cm clearance and the approach by the ring at (−110.86, −31.60) still has 39.9 cm. Rechecked the routes inside both rooms with `npx tsx tools/real/check_ways.ts hotel pharmacy`, both OK.
- The four game modules plus the packed map grew by 2,187 bytes minified and 1,012 bytes gzipped in a per-file esbuild ES2022 comparison. No new files for the client. Hotel atlas and lamp positions match, so the lobby keeps its existing light. The west and pharmacy lighting still need to be remade.

## First walk and scores on the return

`room.mjs` with guests and the woman learner, and the `town_at.mjs` camera on the Spanish sample with passers-by. Outdoors I let people and windows settle without rendering the four throwaway pictures. The indoor phone frames were 760 × 428. For the indoor desktop inspection I rasterised the actual PC pieces in flat colours at 720 × 405 after detail generation, omitting glass, textures and people. This isolates intersections and missing backs. These checks cover angles 2, 4–12, and two extra close-ups per room. The lobby and pharmacy opened with baked light on the phone at 166,312 and 120,906 room triangles respectively. I used the follow camera at each door and the game's own conversation shot at each approach point. Other main positions are near eye height except in the pool. Extra close-ups include low views of the wheels. Scores out of ten take the weaker tier into account.

### Hotel Mar Azul

| View | Before | Repeat | What stood out on the first walk |
| --- | ---: | ---: | --- |
| H1 Follow, entrance | 6.0 | 8.1 | The arches frame the sea well, but letters in the hotel name break up and the second line disappears. |
| H2 Centre aisle | 6.1 | 8.3 | From 12 m, Recepción is still just points of light against the turquoise tile. |
| H3 Fernanda | 8.2 | 8.2 | Hands on the marble, recognisable tassels and letters in shadow. Very fine number plates. |
| H4 Check-in | 6.9 | 7.6 | Five blank rectangles fanned out next to a generic form. Little to tell what they are. |
| H5 Pool lounge | 8.1 | 8.1 | Rich weave, different cushions and personal effects. Rigid sitting postures. |
| H6 Hammock | 7.6 | 7.6 | Good anchors and sag. The face-down book looks very thin in the glare. |
| H7 Welcome drinks | 7.1 | 7.7 | The easel blocks both jugs from here. The writing is clear on this side only. |
| H8 Lift lounge | 7.7 | 7.7 | Good rug, stone and vase. Lamp foot nearly lost in the carpet. |
| H9 Elevadores | 7.6 | 7.7 | The lift sign is clear. The tiny floor indicators break up at 5 m. |
| H10 Dominoes | 5.6 | 7.6 | No spots on any tile. The line has gaps either side of the doubles. Jagged white hair on the right. |
| H11 Window sofa | 7.6 | 7.6 | Cushions and leaf shadows read well. Fence and rescue ring stretch sideways through the window. |
| H12 Second desk | 7.7 | 7.7 | Customers mask part of the second workstation. Bell, terminals and fluting read well. |

### Farmacia del Puerto

| View | Before | Repeat | What stood out on the first walk |
| --- | ---: | ---: | --- |
| F1 Follow, entrance | 6.7 | 7.7 | The offer is prominent, but the side packets cut into the front row at the corners. The top tier of the glass case seems to float. |
| F2 Approach | 6.9 | 7.8 | The Recetas board masks part of FARMACIA. The waiting line and consulting room remain clear. |
| F3 Don Héctor | 5.7 | 5.7 | A blue striped band crosses his bare neck between chin and open collar. The cabinet and jars frame him well. |
| F4 Order | 7.7 | 7.7 | Strong details on the prescription and blisters. Separate finger shadows and the same blue band. |
| F5 West aisle | 7.6 | 7.6 | Sparsely stocked on phone. Clear sight of the shopper and delivery carton. |
| F6 Drinks fridge | 7.9 | 7.9 | Turno 48 and cold drinks clear, cans in a very orderly row. |
| F7 First aid | 7.6 | 7.6 | Bright window, convincing shopper. Gaps along the shelves, dark line at the plinth. |
| F8 Waiting | 5.3 | 7.9 | Last chair goes through both the rim and the inside of the fig pot. |
| F9 Genéricos | 5.8 | 7.6 | Floating bottles and a bright unsupported strip in a nearly invisible case. |
| F10 Scales | 7.9 | 7.9 | Recognisable scale and pressure station. The reader in front of the display hides most of it. |
| F11 Prescriptions | 8.1 | 8.1 | Four names and real monitor cables. Identical creases on the paper bags. |
| F12 Consulting room | 8.2 | 8.2 | The arrow leads to the right door. 4.2 °C is readable, some medicine cartons repeat. |

The initial phone walk with guests peaked at 426,506 triangles in the hotel and 314,403 in the pharmacy (both at entry). At H7 the back of the easel is the leading hit from behind in `check_room.ts` (70 rays). At F8 the seat's front corner is just 17.3 cm from the axis of the 28.6 cm radius rim. In F9 the shelf is a single transparent plane at 77 cm. The bottles start at 77.8 cm and the lamp stops 5 cm short of both ends, with no supports.

Outdoors I checked the actual west pieces at 640 × 360 on both tiers with a flat geometry pass before distance simplification. It leaves out water, light, glass, people, planting and other sections. The after marks for these views judge the geometry. A separate lit phone run with people covered P1, P2, P8, G5, G4, A3, A8 and A4 before the fixes, up to 330,318 triangles. The full town took about seven minutes to produce its first phone frame after opening, plus the time to load it. The PC colour pass timed out.

### Pool

| View | Before | Repeat | What stood out on the first walk |
| --- | ---: | ---: | --- |
| P1 From the gate | 8.3 | 8.3 | Water, coping, tree shadows and a clear way in. The white frame gets lost in the sky. |
| P2 Over the steps | 5.6 | 7.9 | The handrail ends in the water well above the tiles. Beautiful blue nosings. |
| P3 In the shallows | 7.7 | 7.7 | Weak definition on the ladder. Good sightline to the umbrellas. |
| P4 From the east | 7.8 | 7.8 | Four squared-off backs, relieved by the two towels. |
| P5 By the orange pair | 7.6 | 7.6 | Drape over the chair edge, but the little table loses both drinks on phone. |
| P6 Between parasols | 7.6 | 7.8 | Clear exit and ring. Rail ends look cut off from here too. |
| P7 Down the ladder | 7.8 | 7.8 | Collars on the paving, regular treads and room to turn. |
| P8 By the rescue ring | 5.4 | 7.9 | Two grey hooks through the ring itself. Nothing connects them to the fence. |
| P9 Along the west fence | 7.5 | 7.6 | Pickets end just above grass. Repeated spacing reads well. |
| P10 From the water | 7.6 | 7.6 | Interesting change of scale. Rigid line of high windows above the fence. |

### Hotel garden and service path

| View | Before | Repeat | What stood out on the first walk |
| --- | ---: | ---: | --- |
| G1 From the avenue | 7.7 | 7.7 | A clear route past the downpipe to the open gate. Bare corner. |
| G2 Around the corner | 7.6 | 7.7 | Meter, cable and sill edges read well. Fence stands just off the lawn. |
| G3 Along the pool | 7.6 | 7.6 | Passable strip between the window wall and the pickets, repeated sills. |
| G4 Towards Lavandería | 6.7 | 7.7 | The cart stands on four needles. Good service entrance, lamp and grille. |
| G5 Beside the cart | 5.6 | 7.9 | Close view shows the upright tubes end over the path, no castors. |
| G6 Along the washing | 5.8 | 7.7 | End of first sheet hangs below the line. Tops of others cut through it. |
| G7 East flank | 7.5 | 7.5 | Plain wall, offset by curb, power lines and street lamps. |
| G8 From the lawn | 7.8 | 7.8 | Parasols and loungers make a strong silhouette. Repeated AC brackets. |
| G9 Outside the fence | 6.1 | 7.7 | Distinct daylight between the lifebuoy and anything supporting it. |
| G10 From the rear road | 7.2 | 7.6 | Nice shutters and alternating balconies. Three identical hems on the line. |

### West end of the avenue

| View | Before | Repeat | What stood out on the first walk |
| --- | ---: | ---: | --- |
| A1 Coming west | 7.9 | 7.9 | Cross, arcades, curb and crossing make the two destinations distinct. |
| A2 Pharmacy corner | 7.8 | 7.8 | Projecting cross and awning, convincing scooter. Bicycle looks light on phone. |
| A3 Pharmacy steps | 7.9 | 7.9 | Handles, small lamps, bell and notice at hand height, well framed. |
| A4 Delivery bike | 7.2 | 7.2 | Grips and carrier read well. Phone drops the spokes. |
| A5 Side wall | 7.5 | 7.5 | Long plain stretch between boxes and compressor in the mesh pass. |
| A6 Looking east | 7.8 | 7.8 | Broken centre line, repetition of awnings and lights. |
| A7 Opposite the hotel | 7.7 | 7.7 | Strong rhythm of arches. Tall sign above normal field of view. |
| A8 Under the canopy | 7.6 | 7.6 | Deep return and ceiling beams. Broad doors look plain in this light. |
| A9 Luggage | 5.9 | 7.7 | Street lamp in the line of sight. From a step sideways the trolley has four hollow hoops which stop short of the platform. |
| A10 Road leaving town | — | — | The separate road and terrain west of x −112 are absent in this mesh pass. Checked both lanes numerically below. |
| A11 Pharmacy bench | 7.9 | 7.9 | Curved arms, slats and foot plates, and room to pass. |
| A12 Under the arches | 7.8 | 7.8 | Alternating pendants and the dark bordered runner frame the entrance. |

## Still visible

Of the 55 scored views, only F3 and A4 still fall below 7.5. A10 was a measurement only.

- F3 **5.7**, also F4. On both phone passes the pharmacist has a striped blue band from chin to collar. H10 shows jagged grey hair at the temple on the right, especially visible in H7. Both are for the team handling people.
- A4 **7.2**. The crate bicycle viewed from (−84.6, 1.62, −1.34) has bare rims on phone. The shared wheel in `town/things.ts` sets all ten spokes per wheel to PC only. Restoring them adds 120 triangles to the phone in this view and other bikes use that code. Left the budget and those bikes alone.
- H11. Some pool objects stretch at the lobby window. The ring is round outdoors. Left the existing window projection alone. The very thin number plates at reception and the repeated cartons are visible at close range. They still agree with the first round and the conversations.

## Sound on this walk

The counter heights, hotel key tags, drinks, hammock ties, ladder position, pool gate, cross, consultation arrow, pressure station and cold cabinet all made sense from the walking or talking positions. F10–12 still show the same scale, labelled prescription bags and cold display. No new route obstruction or learner blocker found. For A10 I checked `drive/exits.ts` on both traffic lanes every 20 cm from x −110 through −125. All 152 samples have a road surface. The largest successive rise or fall is 2.26 mm and the smallest margin over the underlying terrain is 18.56 mm, including the 4 mm asphalt offset.

## Cameras for checking the new lighting

With the Spanish sample running on port 5211, use these views to check the chair, rescue ring, laundry cart, sheets and pool rail. Drop `--phone` for the computer.

```sh
REAL_PORT=5211 node tools/real/room.mjs /tmp/f8 pharmacy --guests --phone --hero=woman '{"name":"F8","w":760,"h":428,"hero":false,"cam":[3.76,1.65,3.32],"look":[6,1.1,4.7],"fov":56}'
REAL_PORT=5211 node tools/real/town_at.mjs /tmp/west '{"P8":[[-110.12,1.8,-31.85],[-111.45,0.9,-31.55],61],"G5":[[-89,1.73,-44.5],[-93,1.3,-42],57],"G6":[[-83,1.8,-47],[-103,1.8,-48],59],"P2":[[-104.8,1.8,-26],[-104.3,-0.17,-28.6],58]}' --phone --size=760x428
```

## Measurements before repair

- Pool at (−106, −32), `town/props.ts`. Both ends of the ring brackets start at x −111.42, 8 cm from the fence centreline at −111.50. Even a thick upright has a radius of only 3 cm. The rail at the steps ends at (−103.42, −0.52, −28.42), beyond the last tread in x by 10.5 cm. The shallow bed there is −1.16 + 0.152 = −1.008 m (`world/pool.ts`, `town/basin.ts`), leaving 48.8 cm under the open tube.
- Garden, `town/west.ts`. The top of each of the three sheets is at 2.09 m at the ends. The line slopes from 2.15 to 2.06 m over 2.8 m. The outer left corner at 8.25 is 52 mm below the line before allowing for its 7 mm radius. The four laundry trolley legs end 5 cm above even the nominal paving.
- Lobby, `rooms/hotel.ts`. The support pass of `npx tsx tools/real/check_room.ts hotel 12` found no hanging pieces at its 3 cm tolerance. All 21 dominoes use plain ivory boxes. The two rows of standing tiles and the played tiles have no spots or dividers.
