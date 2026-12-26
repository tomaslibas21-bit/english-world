New light needed · Puerto Colibrí · pharmacy

# Puerto Colibrí · Hotel Mar Azul and the west end of the avenue

I took the 50 minutes in the assignment over the general 90 minutes. The Spanish sample is from edb71bce7, the SHA returned by both the requested fetch and `git ls-remote origin refs/heads/realistic-sample`. The checkout tracks only main by default. I used the fetched commit in the separate worktree. There was no tomas.md.

I counted the lobby, garden, pool, pharmacy and western avenue separately. The street includes both shop fronts. At the edges shared with the promenade and café street I judged the view into this patch. I left the first round's room numbers, 18:10 sunset, sale 214 and pool climb changes in place.

## Repairs and repeat views

### Pharmacy · one change to fixed geometry in `src/game/real/rooms/pharmacy.ts`

- F8 **5.3 → 7.9**. Looking from (3.76, 1.65, 3.32) the curved lip of the pot used to run up through the waiting chair. Moved the fig with its pot 15 cm towards the window and reduced the pot radius 1 cm. The nearest point of the seat is at least 31 cm away in z alone, clear of the 27.6 cm lip. The same view and a second one from (4.9, 1.33, 4.7) now show floor between them.
- F9 **5.8 → 7.6**. At (1.4, 1.65, 1.47) a row of bottles hung in space. Matched the glass height to the row, made its edge visible with a 16 mm channel between the posts and joined the strip light to the upper frame. The repeat shows the channel supporting the whole row. F7 keeps its sightline over the case.
- F1 **6.7 → 7.7**. The first thing on the left through the door was a pallet with two 30 cm end packs squeezed into the roughly 38 cm gap between long rows. Repacked the ends one across, trimmed the hidden core and rested four bags on it. Repeat from (−0.36, 1.65, 3.98) shows intact seams at both front corners and across the top. Same offer, four designs, same pallet.
- F2 **6.9 → 7.8**. Both counter signs now hang with 2.23 m clearance. From (0.6, 1.65, 1) their projected tops fall below the shop name. There is a visible strip of shelving between them and the name board. F4–6 and F10–12 are byte-identical on the second desktop geometry pass. F3 still has the collar issue.

The pharmacy now has 119,330 / 207,102 room triangles, down from 120,906 / 208,802 (phone / PC). Counts include loose detail and phone thinning. Positions, normals and UVs are finite. Solids, tall objects, lamps, windows and people have the same combined fingerprint, 1153564580. The light atlas placement did change.

These are provisional marks from the repeated geometry views, pending new baked light. The PC close-ups in the lobby also confirm the entirely missing rear of the easel and blank tiles.

### Hotel · signs in `src/game/real/rooms/hotel.ts`

- H1, H2 and H9. At 760 × 428 the hairlines in the hotel name were isolated dots. The second line and the two floor indicators nearly vanished. Opaque blue enamel now carries the same hotel name and reception text, with warm bold lettering and a fine brass line. The lift numbers have a dark ground. The layers behind the signs keep their places in the light atlas but are no longer drawn.
- H7. Coming from the drinks, the chalkboard disappeared between the three sticks. The wooden board now carries a reverse face with opposite winding and normals using the same atlas patch. The same repeat view at (2.94, 1.65, 7.26) now shows a complete board. The front is byte-identical on the PC geometry pass. The printed face and all times are unchanged. H7 including the reverse **7.1 → 7.7**.
- Checked all fixed positions and packed rectangles before and after (same rolling hash 860771723), as well as solid, lamp, glass and guest data (−1694297636). Rendering 166,302 / 266,517 room triangles instead of 166,312 / 266,535. Verified that the loose face reverses both indices and normals on both tiers. Both rooms pass `tools/real/check_ways.ts hotel pharmacy` after the pharmacy work.

### Hotel · dominoes in `src/game/real/rooms/hotel.ts`

- H10. A guest looking down at the café table saw 21 blank white blocks. Printed a double-six game onto the existing faces, with a brass pin in the centre and each player's hand facing their seat. Checked by counting the circles in the print callbacks through the UVs of the actual pieces. Both tiers have 21 distinct pairs, 11 on the table and ten standing. The sequence is 63 33 35 51 11 14 42 26 60 04 45. All ten joins match, both doubles are crosswise and none of the ten standing faces points away from its chair. Kept the spacing beside doubles to leave the bake intact.

### Hotel · check-in in `src/game/real/rooms/hotel.ts`

- H4. Five almost blank rectangles at arm's length now have alternating dark and cream hotel sleeves with a setting sun and the sea in the lobby's colours. Both prints share the existing picture sheet. Verified five top faces have the artwork on both tiers and all 23 additional prints (including the dominoes) fit. Same light placement and triangle totals as for the signs. The incremental project type check exits 0.

## First walk

`room.mjs` with guests and the woman learner, and the `town_at.mjs` camera on the Spanish sample with passers-by. Outdoors I let people and windows settle without rendering the four throwaway pictures. The sample uses 760 × 428 on phone and 960 × 540 on computer. For the indoor desktop inspection I also rasterised the actual PC pieces in flat colours at 720 × 405 after detail generation, omitting glass, textures and people. This isolates intersections and missing backs. These checks cover angles 2, 4–12, and two extra close-ups per room. The lobby and pharmacy opened with baked light on the phone at 166,312 and 120,906 room triangles respectively. The door uses the follow camera, the conversation uses the game's own shot at the approach point. Other positions are at eye height except in the pool. Scores out of ten take the weaker tier into account.

### Hotel Mar Azul

| View | Before | What stands out |
| --- | ---: | --- |
| H1 Follow, entrance | 6.0 | The arches frame the sea well, but letters in the hotel name break up and the second line disappears. |
| H2 Centre aisle | 6.1 | From 12 m, Recepción is still just points of light against the turquoise tile. |
| H3 Fernanda | 8.2 | Hands on the marble, recognisable tassels and letters in shadow. Very fine number plates. |
| H4 Check-in | 6.9 | Five blank rectangles fanned out next to a generic form. Little to tell what they are. |
| H5 Pool lounge | 8.1 | Rich weave, different cushions and personal effects. Rigid sitting postures. |
| H6 Hammock | 7.6 | Good anchors and sag. The face-down book looks very thin in the glare. |
| H7 Welcome drinks | 7.1 | The easel blocks both jugs from here. The writing is clear on this side only. |
| H8 Lift lounge | 7.7 | Good rug, stone and vase. Lamp foot nearly lost in the carpet. |
| H9 Elevadores | 7.6 | The lift sign is clear. The tiny floor indicators break up at 5 m. |
| H10 Dominoes | 5.6 | No spots on any tile. The line has gaps either side of the doubles. Jagged white hair on the right. |
| H11 Window sofa | 7.6 | Cushions and leaf shadows read well. Fence and rescue ring stretch sideways through the window. |
| H12 Second desk | 7.7 | Customers mask part of the second workstation. Bell, terminals and fluting read well. |

### Farmacia del Puerto

| View | Before | What stands out |
| --- | ---: | --- |
| F1 Follow, entrance | 6.7 | The offer is prominent, but the side packets cut into the front row at the corners. The top tier of the glass case seems to float. |
| F2 Approach | 6.9 | The Recetas board masks part of FARMACIA. The waiting line and consulting room remain clear. |
| F3 Don Héctor | 5.7 | A blue striped band crosses his bare neck between chin and open collar. The cabinet and jars frame him well. |
| F4 Order | 7.7 | Strong details on the prescription and blisters. Separate finger shadows and the same blue band. |
| F5 West aisle | 7.6 | Sparsely stocked on phone. Clear sight of the shopper and delivery carton. |
| F6 Drinks fridge | 7.9 | Turno 48 and cold drinks clear, cans in a very orderly row. |
| F7 First aid | 7.6 | Bright window, convincing shopper. Gaps along the shelves, dark line at the plinth. |
| F8 Waiting | 5.3 | Last chair goes through both the rim and the inside of the fig pot. |
| F9 Genéricos | 5.8 | Floating bottles and a bright unsupported strip in a nearly invisible case. |
| F10 Scales | 7.9 | Recognisable scale and pressure station. The reader in front of the display hides most of it. |
| F11 Prescriptions | 8.1 | Four names and real monitor cables. Identical creases on the paper bags. |
| F12 Consulting room | 8.2 | The arrow leads to the right door. 4.2 °C is readable, some medicine cartons repeat. |

The initial phone walk with guests peaked at 426,506 triangles in the hotel and 314,403 in the pharmacy (both at entry). At H7 the back of the easel is the leading hit from behind in `check_room.ts` (70 rays). At F8 the seat's front corner is just 17.3 cm from the axis of the 28.6 cm radius rim. In F9 the shelf is a single transparent plane at 77 cm. The bottles start at 77.8 cm and the lamp stops 5 cm short of both ends, with no supports.

## Measurements to compare with the pictures

- Pool at (−106, −32), `town/props.ts`. Both ends of the ring brackets start at x −111.42, 8 cm from the fence centreline at −111.50. Even a thick upright has a radius of only 3 cm. The rail at the steps ends at (−103.42, −0.52, −28.42), beyond the last tread in x by 10.5 cm. The shallow bed there is −1.16 + 0.152 = −1.008 m (`world/pool.ts`, `town/basin.ts`), leaving 48.8 cm under the open tube.
- Garden, `town/west.ts`. The top of each of the three sheets is at 2.09 m at the ends. The line slopes from 2.15 to 2.06 m over 2.8 m. The outer left corner at 8.25 is 52 mm below the line before allowing for its 7 mm radius. The four laundry trolley legs end 5 cm above even the nominal paving.
- Lobby, `rooms/hotel.ts`. The support pass of `npx tsx tools/real/check_room.ts hotel 12` found no hanging pieces at its 3 cm tolerance. All 21 dominoes use plain ivory boxes. The two rows of standing tiles and the played tiles have no spots or dividers.
