no new light

# Puerto Colibrí waterfront · eyes-es-6

I used `origin/realistic-sample` at `edb71bce7`. I took the fifty minutes in the order over the longer round-two clock. I followed `places.txt` for the boundary. El Muelle here means the gate, two terraces, walk, outside of the restaurant and what one sees through its openings. The separate room belongs to rooms-es-2. I found no tomas.md in the hunt papers.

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

- **El Muelle's slate stands over water.** At the right rail approaching the doorway the board appears to hang in front of the ropes. Its two legs run down to nothing. The front deck ends at z = −73.9. Its approach ends at x = −28.5. The feet sit outside both, at z ≈ −73.86 and −73.68, with the nearer one over 40 cm east of the approach. See `town/beach.ts` at the slate marked HOY.
- **The six rental boards float above the sand.** At La Ola the bottoms of the coloured faces are 73, 58, 44, 35, 26 and 17 mm above the sand from sea to shore. Measured their vertices in world space after the stand's rotation.
- **All four terrace tables have a centrepiece through the parasol pole on computer.** In `town/beach.ts`, `laid` puts its centre 36.1 mm from the axis. The radii at the lip are 34 and 21 mm, a 19 mm overlap. The pole starts at 74 cm above the deck, below the table surface at 75.3 cm. The phone omits the place settings.
- **The red crate by the fishing net floats.** Beside the coil at (20.9, −67.9), the blue crate ends at 25 cm. The upper one begins at 27 cm on a different angle. This is easiest to see from the side.

## Walk

I staged matching phone (640 × 360) and computer (864 × 486) views at about 1.65 m above the local surface, including talk positions, downward looks beside objects and views back towards shore. Both full-town runs of `town_at.mjs` reached their 400-second limit before the first image. I am retrying with longer waits. For close inspection I also rendered the actual beach, promenade props, boats and sand in isolation via `browser.mjs`, using plain materials and level water. These views test geometry, without people, foliage, other districts or baked lighting. I excluded absent details caused by the harness. The regular town sample also omits ride boats and some actors. The longer phone run did render the learner approaching El Muelle. The gap in the rope binding on the left post is visible under the normal lights too (404,586 triangles, 205 calls).

`check_hang.ts 300` flagged the hammock and its two rope wraps on this stretch. The separate `plants.ts` function `tied` centres the two stems through those rings at 1.74 m, so these are false positives for a test of static pieces alone.

### Before · each view out of ten

The two numbers give phone and computer, in that order. I judged visible support, readability and clearance. Camera names identify the same view in both passes. The separate close looks use the same local geometry. The district-only renderer bypasses town culling, so its counts are unsuitable as frame budgets.

| Place and view | Before | What catches the eye |
| --- | --- | --- |
| Muelle · gate | 7.5 / 7.5 | Binding vanishes into the left gatepost in patches. |
| path | 8 / 8 | Slats lead straight to the door. The near post partly hides HOY. |
| door | 7.5 / 7.5 | Clear of chairs, though one can see a stray strut beside the menu. |
| menu | 5 / 5 | No deck below either foot of the slate. |
| dine | 7.5 / 7 | Bare tabletops on phone, pole through a vessel on computer. |
| rail | 8 / 8 | Two sagging lines run to sockets on the posts. |
| piles | 8 / 8 | Diagonal timbers carry into the water. Rear wall rather blank. |
| roof | 8 / 8.5 | Frayed thatch and a convincing change of pitch around the corner. |
| terrace | 7.5 / 6 | Looking down one sees the parasol through the little yellow pot. |
| Cocos · cart | 8 / 8 | Legible even behind the wheels. Roof bars poke through the stripes. |
| talk | 8 / 8 | Clear sight line over the fruit. The row of stems is very even. |
| fruit | 7.5 / 7.5 | Gold strip breaks through the counter in front of the tray. |
| wheel | 8 / 8 | The forks connect to the axle. Tyres nearly touch the sign. |
| shade | 7.5 / 7.5 | Scalloped edges meet the rail, poles visible through the top. |
| back | 7.5 / 7.5 | Repeated fruit orientation. Handgrip clears rear wheel. |
| east | 8 / 8 | Clear route past the handle and lip of the sea wall. |
| west | 8 / 8 | Yellow canopy is distinct between the palapas. |
| Boats · nets | 7.5 / 8 | Thin strands shimmer at this scale. Floats on computer help. |
| crates | 6 / 6 | Daylight between upper and lower corner blocks. |
| blue | 8 / 8 | Oar across both seats, floor ribbing very faint. |
| stern | 8 / 8 | Fuel line reaches the tank. No obstruction above tiller. |
| pink | 7 / 7 | Stripes read well, outside flank blank where name expected. |
| green | 8 / 8 | Painter and fender visible. Seats appear securely fitted. |
| bay | 8 / 8 | Coil and cleat follow the raised bow. |
| slip | 7 / 7 | Name absent just below stripe of gold motorboat. |
| boat | 8 / 8 | Small lamp at the bow and a fender where one boards. |
| water | 8 / 8 | Tiller and paddle run clear of one another. |
| Beach · westend | 7.5 / 7.5 | Rhythm of shades is regular, varied towels break it up. |
| beds | 8 / 8 | Folded towel drops over the edge. Cooler clears the centre post. |
| towel | 5.5 / 5 | Pink stripes cut away in teeth. Whole fringe lost on computer. |
| surf | 7 / 7 | Outside boards lean into one another in front of La Ola. |
| boards | 6 / 6 | Orange and blue edges merge when one passes close. |
| rack | 6.5 / 6.5 | Six tails lack contact. White board meets sea wall at its side. |
| kayaks | 7 / 7 | Gap between each curved keel and both bent supports. |
| castle | 6.5 / 6.5 | Handle of red spade stops short of its blade. |
| sling | 8.5 / 8.5 | Cords fan to both corners. Centre bows under its own weight. |
| guard | 8 / 8 | Ladder and rescue float read from shore, sign fits the rails. |
| farend | 7.5 / 7.5 | Long straight edge, steps interrupt the repeating wall caps. |
| sand | 5.5 / 5 | Orange towel at the opposite end loses the same edge. |
| Promenade · sign | 8 / 8 | Wide enough to need a step back to read it all. |
| paint | 8 / 8 | Edges catch the light even at a grazing angle. |
| tours | 7.5 / 8 | The phone loses pamphlets, keeps the full destination. |
| guide | 7.5 / 8 | Bare rear boards on phone. Clear space above counter. |
| walk | 8 / 8 | Repetitive bollards but a clean walking line. |
| bench | 7.5 / 7.5 | Twin globes merge in profile. Bases meet paving. |
| wall | 8 / 8 | Seating leaves the stair opening clear. |
| end | 7.5 / 7.5 | Sparse at the bend. The last bench faces the sea. |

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
