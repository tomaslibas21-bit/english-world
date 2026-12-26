New light needed — Puerto Colibrí, beach (brightness and colour).

# Puerto Colibrí waterfront · eyes-es-6

I used `origin/realistic-sample` at `edb71bce7`. I used the fifty-minute limit in the assignment. I followed `places.txt` for the boundary. El Muelle here means the gate, two terraces, walk, outside of the restaurant and what one sees through its openings. The separate room belongs to rooms-es-2. I found no tomas.md in the hunt papers.

## Findings and repairs

- **Unreadable boat names on both sides.** Walking up to the beached fishing boats or looking across the motorboat bows one sees a blank band. `sea/boats.ts` paints name and number into a canvas but draws the front faces only. On the right the cross product of increasing z and increasing height points to −x. On the left the winding reverses with the hull, again facing inward. I counted no outward triangles on either model and checked both sides from the same height on both tiers. The Mexican names and QR registrations belong in Puerto Colibrí. The boat builder is shared with Maple Harbor.

  I reversed the triangle order in the existing mesh for `EDITION.id === "es"` only, before computing the normals. No changes to the names, boats' positions, or triangle count. All 512 triangles across eight boats now face out on each tier, up from zero. Checked both sides of Lupita, La Güera, Mi Rosalba, Marea Alta and Tres Hermanos at y = 1.48 m. Their names read left to right on both flanks, 5 → 8/10 for lettering in each close view on each tier. Small registration numbers still need a close look on phone. Recheck with `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_boats.mjs`.
- **Gear protrudes through all three beached fishing boats.** A triangular white patch breaks the red underside below the bow on the +x side of each hull. Casting from outside at the cooler vertices in the actual `Boats` mesh shows penetration up to 120 mm on phone and 119 mm on computer. They all carry the same box at local x = 0.2.

  I centred the cooler and its lid under the forward deck for Spanish lanchas in `sea/boats.ts`. `check_boats.mjs` now casts a ray at each corner from the corresponding side. All 48 phone vertices sit at least 79 mm inside and all 192 computer vertices at least 80 mm inside. The large white wedge is gone below Mi Rosalba, Marea Alta and Tres Hermanos in matching views on both tiers. On close inspection, two smaller pale flecks still showed through both sides.

  I traced the flecks through the red bottom paint to the forward seat base at local z = 1.85 (10 mm through on phone, 9 mm on computer) and the bulkhead at z = 2.166 (18 and 19 mm). In `sea/boats.ts` I narrowed the Spanish lancha's pedestal by 20 mm each side and fitted the partition to the width at the actual floor instead of 8 cm higher. The seats stayed put. The test now isolates the two fittings by colour and position. Their lower corners clear the outside by at least 9 and 45 mm respectively on both tiers. The red paint is continuous in all twelve side views of the three boats. I checked the view inside again as well.
- **Five towels disappear into the shore.** Walking seaward past the loungers, the landward edge of the striped cloth breaks up, most obviously the pink one at (−58.4, −70.4) on both tiers. Sampling every vertex of the nine strips against `groundY` gives the following ranges in mm, west to east, including the change of slope at −70.6. A negative height means sand in front of the fabric.

  | x | −85 | −58.4 | −1 | 36.5 | 82.5 |
  | --- | --- | --- | --- | --- | --- |
  | Before | −5 to 89 | −4 to 82 | −2 to 94 | −6 to 96 | −2 to 93 |
  | After | 5 to 13 | 5 to 13 | 5 to 12 | 5 to 13 | 5 to 13 |

  In `town/beach.ts` I fitted the existing vertices to the shore in world space, adjusted the normals, followed the cloth with the fringe and belongings, and shifted the sandals 9 cm clear. In both sets of repeat views the teeth are gone, even at the pink towel's uphill edge. The computer fringe runs the whole width.

- **El Muelle's slate stands over water.** At the right rail approaching the doorway the board appears to hang in front of the ropes. Its two legs run down to nothing. The front deck ends at z = −73.9. Its approach ends at x = −28.5. The feet sit outside both, at z ≈ −73.86 and −73.68, with the nearer one over 40 cm east of the approach. In `town/beach.ts` I used the two timbers as horizontal battens behind HOY, fastening them to the rail post at (−28.38, −73.95). Their ends now run inside the 14 cm radius of the post. The slate stays east of x = −28.33, clear of the 3 m walk. No feet dangle over the water and the entire menu reads from the right rail. From the middle of the doorway a foreground rope still crosses the view obliquely.

  At the entrance from the promenade, the bindings on the two slightly bent timbers ran through the wood on one side and stood away on the other. Centring them on the trunks at binding height closed the holes. The left binding is now continuous even at phone size.
- **The six rental boards float above the sand.** At La Ola the bottoms of the coloured faces are 73, 58, 44, 35, 26 and 17 mm above the sand from sea to shore. Measured their vertices in world space after the stand's rotation. In `town/beach.ts` I set the height from each footprint and accounted for length where each back rests on the top rail. All six tails now enter the sand by about 7 mm. The outside orange and blue boards also leaned across each other. The minimum horizontal gap between the edge profiles went from −20 to +47 mm by easing their lean. In the close views one can see sand between the two outlines.

  The curved bottoms of the two kayaks behind La Ola sat about 3 cm above the horizontal arms holding them. I raised the four bracket arms 33 mm to meet the keels at x = ±0.9 in the rack. Both views now show contact.
- **All four terrace tables have a centrepiece through the parasol pole on computer.** In `town/beach.ts`, `laid` puts its centre 36.1 mm from the axis. The radii at the lip are 34 and 21 mm, a 19 mm overlap. The pole starts at 74 cm above the deck, below the table surface at 75.3 cm. I moved the candle from (3, −2) to (7, −5) cm on the tabletop. The mesh gives 31–32 mm clear on every table. The computer view from above shows daylight between each candle and the pole. The phone omits the place settings.
- **The red crate by the fishing net floats.** Beside the coil at (20.9, −67.9), the blue crate ends at 25 cm. The upper one begins at 27 cm on a different angle. This is easiest to see from the side. In `town/beach.ts` I aligned the corner blocks and lowered the upper crate by 2 cm. The four corners now meet at 25 cm in the close view.
- **The sandcastle spade is in two pieces.** Approaching along the sand, one sees a gap of nearly 2 cm between the tip of the handle and the blade. I ran the tip into the blade in `town/beach.ts` and lowered the blade 14 mm onto the sand. Both tiers now show a single red spade.
- **Black bars through the canopy and gold through the counter at Cocos fríos.** Looking from the promenade, the stays poked through two of the yellow stripes. Looking down on the coconuts, the rim of the sign broke through the worktop by 10 mm. In `town/props.ts` I reduced the sag from 37 to 19 mm and lowered the sign by 15 mm on the coconut cart alone. Both stripes now run unbroken and the metal lip is continuous. The wheels still leave the lettering legible.

## Checks and limits

I grouped the fixed repairs in the single beach district for one lighting pass. In the beach kit the count held at 360,156 triangles plus 195,966 loose, before culling and detail selection. No new geometry, textures, shader work or changes to resolution. `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_beach.mjs` passes for all 45 strips, all 12 board faces and all four table settings. These are geometry checks. The district still needs both lighting sheets rebuilt.

I regenerated `town/ways.json` with the Spanish `walkmap.ts` after the fixed repairs. Its read-back succeeded. The file shrank by 251 bytes. Comparing the decoded maps, all 412 changed cells were below z = −58. At a conservative 34 cm minimum for both distance fields, 14 cells opened and two closed beside the boards and crates. On nine lines sampled every 5 cm or less with `Ways.floor` and `Ways.room` (30 cm step and radius), all 3,846 previously clear samples stayed clear. These cover the gate to the restaurant, the menu approach, the coconut cart, both lengths of promenade, rentals, sand and fishing boats. No paths, doors, counters, seats, tables or people moved. Regenerate once after combining other districts' map changes.

## Walk

I staged matching phone (640 × 360) and computer (864 × 486) views at about 1.65 m above the local surface, including talk positions, downward looks beside objects and views back towards shore. Both full-town runs of `town_at.mjs` reached their 400-second limit before the first image. On retry the computer run still had no frame after about 18 minutes, so I stopped it. For close inspection I also rendered the actual beach, promenade props, boats and sand in isolation via `browser.mjs`, using plain materials and level water. These views test geometry, without people, foliage, other districts or baked lighting. I excluded absent details caused by the harness. The regular town sample also omits ride boats and some actors. The longer phone run did render the learner approaching El Muelle. The gap in the rope binding on the left post is visible under the normal lights too (404,586 triangles, 205 calls).

`check_hang.ts 300` flagged the hammock and its two rope wraps on this stretch. The separate `plants.ts` function `tied` centres the two stems through those rings at 1.74 m, so these are false positives for a test of static pieces alone.

### Same views before and after · marks out of ten

Each pair gives phone and computer, in that order. The marks refer to the visible geometry in the isolated views. I judged visible support, readability and clearance. Camera names identify the same view in both passes. The separate close looks use the same local geometry. The district-only renderer bypasses town culling, so its counts are unsuitable as frame budgets.

| Place and view | Before | After | Observation on the first pass |
| --- | --- | --- | --- |
| Muelle · gate | 7.5 / 7.5 | 8.5 / 8.5 | Binding vanishes into the left gatepost in patches. |
| path | 8 / 8 | 8 / 8 | Slats lead straight to the door. The near post partly hides HOY. |
| door | 7.5 / 7.5 | 7.5 / 7.5 | Clear of chairs, though one can see a stray strut beside the menu. |
| menu | 5 / 5 | 8 / 8 | No deck below either foot of the slate. |
| dine | 7.5 / 7 | 7.5 / 8 | Bare tabletops on phone, pole through a vessel on computer. |
| rail | 8 / 8 | 8 / 8 | Two sagging lines run to sockets on the posts. |
| piles | 8 / 8 | 8 / 8 | Diagonal timbers carry into the water. Rear wall rather blank. |
| roof | 8 / 8.5 | 8 / 8.5 | Frayed thatch and a convincing change of pitch around the corner. |
| terrace | 7.5 / 6 | 7.5 / 8.5 | Looking down one sees the parasol through the little yellow pot. |
| Cocos · cart | 8 / 8 | 8.5 / 8.5 | Legible even behind the wheels. Roof bars poke through the stripes. |
| talk | 8 / 8 | 8 / 8 | Clear sight line over the fruit. The row of stems is very even. |
| fruit | 7.5 / 7.5 | 8 / 8 | Gold strip breaks through the counter in front of the tray. |
| wheel | 8 / 8 | 8 / 8 | The forks connect to the axle. Tyres nearly touch the sign. |
| shade | 7.5 / 7.5 | 8 / 8 | Scalloped edges meet the rail, poles visible through the top. |
| back | 7.5 / 7.5 | 7.5 / 7.5 | Repeated fruit orientation. Handgrip clears rear wheel. |
| east | 8 / 8 | 8 / 8 | Clear route past the handle and lip of the sea wall. |
| west | 8 / 8 | 8 / 8 | Yellow canopy is distinct between the palapas. |
| Boats · nets | 7.5 / 8 | 7.5 / 8 | Thin strands shimmer at this scale. Floats on computer help. |
| fish | 7.5 / 8 | 7.5 / 8 | From behind, the rope follows the droop of the mesh. Thin strands alias on phone. |
| crates | 6 / 6 | 8 / 8 | Daylight between upper and lower corner blocks. |
| blue | 8 / 8 | 8 / 8 | Oar across both seats, floor ribbing very faint. |
| stern | 8 / 8 | 8 / 8 | Fuel line reaches the tank. No obstruction above tiller. |
| pink | 7 / 7 | 8 / 8 | Stripes read well, outside flank blank where name expected. |
| green | 8 / 8 | 8 / 8 | Painter and fender visible. Seats appear securely fitted. |
| bay | 8 / 8 | 8 / 8 | Coil and cleat follow the raised bow. |
| slip | 7 / 7 | 7.5 / 7.5 | Name absent just below stripe of gold motorboat. |
| boat | 8 / 8 | 8 / 8 | Small lamp at the bow and a fender where one boards. |
| water | 8 / 8 | 8 / 8 | Tiller and paddle run clear of one another. |
| Beach · westend | 7.5 / 7.5 | 7.5 / 7.5 | Rhythm of shades is regular, varied towels break it up. |
| beds | 8 / 8 | 8 / 8 | Folded towel drops over the edge. Cooler clears the centre post. |
| towel | 5.5 / 5 | 8 / 8.5 | Pink stripes cut away in teeth. Whole fringe lost on computer. |
| surf | 7 / 7 | 8 / 8 | Outside boards lean into one another in front of La Ola. |
| boards | 6 / 6 | 8 / 8 | Orange and blue edges merge when one passes close. |
| rack | 6.5 / 6.5 | 8 / 8 | Six tails lack contact. White board meets sea wall at its side. |
| kayaks | 7 / 7 | 8 / 8 | Gap between each curved keel and both bent supports. |
| castle | 6.5 / 6.5 | 8 / 8 | Handle of red spade stops short of its blade. |
| sling | 8.5 / 8.5 | 8.5 / 8.5 | Cords fan to both corners. Centre bows under its own weight. |
| guard | 8 / 8 | 8 / 8 | Ladder and rescue float read from shore, sign fits the rails. |
| farend | 7.5 / 7.5 | 7.5 / 7.5 | Long straight edge, steps interrupt the repeating wall caps. |
| sand | 5.5 / 5 | 8 / 8.5 | Orange towel at the opposite end loses the same edge. |
| Promenade · sign | 8 / 8 | 8 / 8 | Wide enough to need a step back to read it all. |
| paint | 8 / 8 | 8 / 8 | Edges catch the light even at a grazing angle. |
| tours | 7.5 / 8 | 7.5 / 8 | The phone loses pamphlets, keeps the full destination. |
| guide | 7.5 / 8 | 7.5 / 8 | Bare rear boards on phone. Clear space above counter. |
| walk | 8 / 8 | 8 / 8 | Repetitive bollards but a clean walking line. |
| bench | 7.5 / 7.5 | 7.5 / 7.5 | Twin globes merge in profile. Bases meet paving. |
| wall | 8 / 8 | 8 / 8 | Seating leaves the stair opening clear. |
| end | 7.5 / 7.5 | 7.5 / 7.5 | Sparse at the bend. The last bench faces the sea. |

### Repeat the close views

Use `town_at.mjs` with the following positions and targets. Add `--phone` for the cheaper run. For the name check, add the boats from `sea/harbour.ts` in order, and face each bow from either side. The ordinary town sample alone cannot show them.

```json
{
  "gate": [[-30,1.8,-60.2],[-30,2.4,-66],55],
  "cart": [[-14,1.8,-59.95],[-14,1.55,-63.6],54],
  "talk": [[-14.3,1.8,-61.9],[-14,1.5,-63.9],48],
  "fruit": [[-13.43,1.8,-62.37],[-14,1.16,-63.56],51],
  "surf": [[-50.5,1.67,-68.2],[-44.3,1.57,-68.15],55],
  "boards": [[-49.5,1.66,-66.1],[-48,1.04,-67.6],55],
  "towel": [[-58.7,1.55,-71.92],[-58.4,0.15,-70.4],56],
  "sand": [[-85,1.55,-71.86],[-85,0.02,-70.3],56],
  "rack": [[-45.1,1.65,-68.5],[-42.55,1.15,-68.15],56],
  "kayaks": [[-39.5,1.65,-67.2],[-42,1.26,-68.3],54],
  "castle": [[6.5,1.63,-68.6],[6.15,0.25,-70.3],58],
  "menu": [[-28.5,1.97,-72.15],[-27.9,1.28,-73.55],54],
  "terrace": [[-33.5,1.97,-69.84],[-34.4,1.16,-70.05],56],
  "crates": [[21.1,1.66,-66.85],[21.1,0.27,-68],53],
  "pink": [[25.4,1.6,-72.2],[23.5,0.6,-70.4],56],
  "slip": [[-14.6,1.51,-73],[-11.8,0.51,-74.45],58]
}
```
